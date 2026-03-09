import { v } from 'convex/values';

import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';

import { mutation, query } from './_generated/server';
import { requireSignedInUser } from './auth';
import {
  getQuizQuestions,
  getQuizValidationErrors,
  normalizeQuestionInput,
  quizOptionInputValidator,
  validateQuestionInput,
} from './quizHelpers';
import { getActiveSessionForQuiz } from './sessionHelpers';

type AnyCtx = MutationCtx | QueryCtx;

async function assertOwnedQuiz(ctx: AnyCtx, quizId: Id<'quizzes'>) {
  const { userId } = await requireSignedInUser(ctx);
  const quiz = await ctx.db.get('quizzes', quizId);

  if (!quiz) {
    throw new Error('Quiz not found.');
  }

  if (quiz.ownerUserId !== userId) {
    throw new Error('You do not own this quiz.');
  }

  return { quiz, userId };
}

async function getEditorPayload(ctx: QueryCtx, quiz: Doc<'quizzes'>) {
  const questions = await getQuizQuestions(ctx.db, quiz._id);
  const validationErrors = getQuizValidationErrors(questions);
  const activeSession = await getActiveSessionForQuiz(ctx.db, quiz._id);

  return {
    quiz,
    questions,
    validationErrors,
    activeSession:
      activeSession == null
        ? null
        : {
            sessionId: activeSession._id,
            joinCode: activeSession.joinCode,
            status: activeSession.status,
            revealMode: activeSession.revealMode,
          },
  };
}

export const listMine = query({
  args: {},
  handler: async ctx => {
    const { userId } = await requireSignedInUser(ctx);
    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_owner_updated', q => q.eq('ownerUserId', userId))
      .collect();

    const sorted = quizzes.sort(
      (left, right) => right.updatedAt - left.updatedAt,
    );

    return Promise.all(
      sorted.map(async quiz => {
        const questions = await getQuizQuestions(ctx.db, quiz._id);
        const activeSession = await getActiveSessionForQuiz(ctx.db, quiz._id);

        return {
          ...quiz,
          questionCount: questions.length,
          validationErrors: getQuizValidationErrors(questions),
          activeSession:
            activeSession == null
              ? null
              : {
                  sessionId: activeSession._id,
                  joinCode: activeSession.joinCode,
                  status: activeSession.status,
                },
        };
      }),
    );
  },
});

export const create = mutation({
  args: {
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireSignedInUser(ctx);
    const now = Date.now();
    const title = args.title?.trim() ?? 'Untitled quiz';

    return ctx.db.insert('quizzes', {
      ownerUserId: userId,
      title,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getEditor = query({
  args: {
    quizId: v.id('quizzes'),
  },
  handler: async (ctx, args) => {
    const { quiz } = await assertOwnedQuiz(ctx, args.quizId);
    return getEditorPayload(ctx, quiz);
  },
});

export const updateMeta = mutation({
  args: {
    quizId: v.id('quizzes'),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const { quiz } = await assertOwnedQuiz(ctx, args.quizId);
    const title = args.title.trim();

    if (title.length === 0) {
      throw new Error('Quiz title is required.');
    }

    await ctx.db.patch('quizzes', quiz._id, {
      title,
      updatedAt: Date.now(),
    });
  },
});

export const upsertQuestion = mutation({
  args: {
    quizId: v.id('quizzes'),
    questionId: v.optional(v.id('quizQuestions')),
    prompt: v.string(),
    options: v.array(quizOptionInputValidator),
    correctOptionId: v.string(),
    points: v.number(),
  },
  handler: async (ctx, args) => {
    const { quiz } = await assertOwnedQuiz(ctx, args.quizId);
    const input = normalizeQuestionInput({
      prompt: args.prompt,
      options: args.options,
      correctOptionId: args.correctOptionId,
      points: args.points,
    });
    const validationErrors = validateQuestionInput(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors[0]);
    }

    const now = Date.now();

    if (!args.questionId) {
      const activeSession = await getActiveSessionForQuiz(ctx.db, quiz._id);

      if (activeSession) {
        throw new Error('Cannot add questions while a live session is active.');
      }

      const questions = await getQuizQuestions(ctx.db, quiz._id);

      return ctx.db.insert('quizQuestions', {
        quizId: quiz._id,
        position: questions.length,
        prompt: input.prompt,
        options: input.options,
        correctOptionId: input.correctOptionId,
        points: input.points,
        updatedAt: now,
      });
    }

    const question = await ctx.db.get('quizQuestions', args.questionId);

    if (question?.quizId !== quiz._id) {
      throw new Error('Question not found.');
    }

    await ctx.db.patch('quizQuestions', question._id, {
      prompt: input.prompt,
      options: input.options,
      correctOptionId: input.correctOptionId,
      points: input.points,
      updatedAt: now,
    });
    await ctx.db.patch('quizzes', quiz._id, { updatedAt: now });

    return question._id;
  },
});

export const deleteQuestion = mutation({
  args: {
    quizId: v.id('quizzes'),
    questionId: v.id('quizQuestions'),
  },
  handler: async (ctx, args) => {
    const { quiz } = await assertOwnedQuiz(ctx, args.quizId);
    const activeSession = await getActiveSessionForQuiz(ctx.db, quiz._id);

    if (activeSession) {
      throw new Error(
        'Cannot delete questions while a live session is active.',
      );
    }

    const question = await ctx.db.get('quizQuestions', args.questionId);

    if (question?.quizId !== quiz._id) {
      throw new Error('Question not found.');
    }

    await ctx.db.delete('quizQuestions', question._id);

    const remaining = await getQuizQuestions(ctx.db, quiz._id);

    for (const [index, item] of remaining.entries()) {
      if (item.position !== index) {
        await ctx.db.patch('quizQuestions', item._id, { position: index });
      }
    }

    await ctx.db.patch('quizzes', quiz._id, { updatedAt: Date.now() });
  },
});

export const reorderQuestions = mutation({
  args: {
    quizId: v.id('quizzes'),
    questionIds: v.array(v.id('quizQuestions')),
  },
  handler: async (ctx, args) => {
    const { quiz } = await assertOwnedQuiz(ctx, args.quizId);
    const activeSession = await getActiveSessionForQuiz(ctx.db, quiz._id);

    if (activeSession) {
      throw new Error(
        'Cannot reorder questions while a live session is active.',
      );
    }

    const questions = await getQuizQuestions(ctx.db, quiz._id);
    const currentIds = new Set(questions.map(question => question._id));

    if (
      questions.length !== args.questionIds.length ||
      args.questionIds.some(questionId => !currentIds.has(questionId))
    ) {
      throw new Error('Question order is invalid.');
    }

    for (const [index, questionId] of args.questionIds.entries()) {
      await ctx.db.patch('quizQuestions', questionId, { position: index });
    }

    await ctx.db.patch('quizzes', quiz._id, { updatedAt: Date.now() });
  },
});

export const validateStartable = query({
  args: {
    quizId: v.id('quizzes'),
  },
  handler: async (ctx, args) => {
    const { quiz } = await assertOwnedQuiz(ctx, args.quizId);
    const questions = await getQuizQuestions(ctx.db, quiz._id);
    const errors = getQuizValidationErrors(questions);

    return {
      isValid: errors.length === 0,
      errors,
    };
  },
});
