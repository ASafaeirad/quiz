import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';

import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';

import { mutation, query } from './_generated/server';
import { getUserDisplayName, requireSignedInUser } from './auth';
import { getQuizQuestions, getQuizValidationErrors } from './quizHelpers';
import {
  findParticipantByIdentity,
  getActiveSessionForQuiz,
  getAnswersForSessionQuestion,
  getCurrentSessionQuestion,
  getOptionCounts,
  getSessionByJoinCode,
  getSessionParticipants,
  getSessionQuestions,
  getUniqueDisplayName,
  normalizeJoinCode,
  resolveUniqueJoinCode,
  scoreSessionQuestion,
} from './sessionHelpers';

type AnyCtx = MutationCtx | QueryCtx;

type ViewerIdentity =
  | { kind: 'guest'; guestKey: string }
  | { kind: 'none' }
  | {
      kind: 'user';
      userId: Id<'users'>;
      displayName: string;
      avatarUrl: string | null;
    };

async function resolveViewerIdentity(
  ctx: AnyCtx,
  guestKey?: string,
): Promise<ViewerIdentity> {
  const userId = await getAuthUserId(ctx);

  if (userId) {
    const user = await ctx.db.get('users', userId);

    if (user && !user.isAnonymous) {
      return {
        kind: 'user',
        userId,
        displayName: getUserDisplayName(user),
        avatarUrl: user.image ?? null,
      };
    }
  }

  if (guestKey?.trim()) {
    return { kind: 'guest', guestKey: guestKey.trim() };
  }

  return { kind: 'none' };
}

async function assertOwnedSession(ctx: AnyCtx, sessionId: Id<'sessions'>) {
  const { userId } = await requireSignedInUser(ctx);
  const session = await ctx.db.get('sessions', sessionId);

  if (!session) {
    throw new Error('Session not found.');
  }

  if (session.ownerUserId !== userId) {
    throw new Error('You do not own this session.');
  }

  const quiz = await ctx.db.get('quizzes', session.quizId);

  if (!quiz) {
    throw new Error('Quiz not found.');
  }

  return { session, quiz, userId };
}

async function getParticipantForViewer(
  ctx: QueryCtx,
  sessionId: Id<'sessions'>,
  guestKey?: string,
) {
  const identity = await resolveViewerIdentity(ctx, guestKey);
  return findParticipantByIdentity(ctx.db, sessionId, identity);
}

async function buildLeaderboard(
  ctx: QueryCtx,
  sessionId: Id<'sessions'>,
  currentParticipantId?: Id<'sessionParticipants'>,
) {
  const participants = await getSessionParticipants(ctx.db, sessionId);

  return participants.map(participant => ({
    participantId: participant._id,
    displayName: participant.displayName,
    avatarUrl: participant.avatarUrl,
    score: participant.score,
    isCurrentParticipant: participant._id === currentParticipantId,
  }));
}

async function buildQuestionSummary(
  ctx: QueryCtx,
  sessionQuestion: Doc<'sessionQuestions'>,
  includeResults: boolean,
  currentParticipantId?: Id<'sessionParticipants'>,
) {
  const answers = await getAnswersForSessionQuestion(
    ctx.db,
    sessionQuestion._id,
  );
  const currentAnswer = currentParticipantId
    ? (answers.find(answer => answer.participantId === currentParticipantId) ??
      null)
    : null;

  return {
    sessionQuestionId: sessionQuestion._id,
    questionIndex: sessionQuestion.questionIndex,
    prompt: sessionQuestion.prompt,
    points: sessionQuestion.points,
    status: sessionQuestion.status,
    options: sessionQuestion.options.map(option => {
      const result = getOptionCounts(sessionQuestion, answers).find(
        item => item.id === option.id,
      );

      return {
        id: option.id,
        label: option.label,
        count: includeResults ? (result?.count ?? 0) : null,
        isCorrect: includeResults ? (result?.isCorrect ?? false) : null,
      };
    }),
    answeredCount: answers.length,
    correctOptionId: includeResults ? sessionQuestion.correctOptionId : null,
    selectedOptionId: currentAnswer?.selectedOptionId ?? null,
    isCorrect: includeResults ? (currentAnswer?.isCorrect ?? null) : null,
  };
}

async function buildCompletedSummaries(
  ctx: QueryCtx,
  sessionId: Id<'sessions'>,
  currentParticipantId?: Id<'sessionParticipants'>,
) {
  const questions = await getSessionQuestions(ctx.db, sessionId);

  return Promise.all(
    questions.map(question =>
      buildQuestionSummary(ctx, question, true, currentParticipantId),
    ),
  );
}

async function buildHostView(ctx: QueryCtx, session: Doc<'sessions'>) {
  const currentQuestion = await getCurrentSessionQuestion(ctx.db, session);
  const participantCount = (
    await ctx.db
      .query('sessionParticipants')
      .withIndex('by_session', q => q.eq('sessionId', session._id))
      .collect()
  ).length;
  const totalQuestions = (
    await ctx.db
      .query('quizQuestions')
      .withIndex('by_quiz_position', q => q.eq('quizId', session.quizId))
      .collect()
  ).length;

  const currentQuestionView =
    currentQuestion == null
      ? null
      : await buildQuestionSummary(
          ctx,
          currentQuestion,
          session.status !== 'question_open',
        );

  const showScores =
    session.status === 'question_reveal' || session.status === 'completed';

  return {
    sessionId: session._id,
    quizId: session.quizId,
    title: (await ctx.db.get('quizzes', session.quizId))?.title ?? 'Quiz',
    joinCode: session.joinCode,
    revealMode: session.revealMode,
    status: session.status,
    participantCount,
    totalQuestions,
    currentQuestionIndex: session.currentQuestionIndex,
    currentQuestion: currentQuestionView,
    leaderboard: showScores ? await buildLeaderboard(ctx, session._id) : [],
    summaryQuestions:
      session.status === 'completed'
        ? await buildCompletedSummaries(ctx, session._id)
        : [],
  };
}

async function buildPlayerView(
  ctx: QueryCtx,
  session: Doc<'sessions'>,
  guestKey?: string,
) {
  const participant = await getParticipantForViewer(ctx, session._id, guestKey);
  const currentQuestion = await getCurrentSessionQuestion(ctx.db, session);
  const currentQuestionView =
    currentQuestion == null
      ? null
      : await buildQuestionSummary(
          ctx,
          currentQuestion,
          session.status !== 'question_open',
          participant?._id,
        );
  const leaderboardVisible =
    session.status === 'question_reveal' || session.status === 'completed';
  const participantCount = (
    await ctx.db
      .query('sessionParticipants')
      .withIndex('by_session', q => q.eq('sessionId', session._id))
      .collect()
  ).length;

  return {
    sessionId: session._id,
    quizId: session.quizId,
    title: (await ctx.db.get('quizzes', session.quizId))?.title ?? 'Quiz',
    joinCode: session.joinCode,
    revealMode: session.revealMode,
    status: session.status,
    participantCount,
    participant:
      participant == null
        ? null
        : {
            participantId: participant._id,
            displayName: participant.displayName,
            avatarUrl: participant.avatarUrl,
            score: participant.score,
          },
    currentQuestion: currentQuestionView,
    answeredCount: currentQuestionView?.answeredCount ?? 0,
    leaderboard: leaderboardVisible
      ? await buildLeaderboard(ctx, session._id, participant?._id)
      : [],
    summaryQuestions:
      session.status === 'completed'
        ? await buildCompletedSummaries(ctx, session._id, participant?._id)
        : [],
  };
}

function ensureQuestionCanAdvance(_ctx: MutationCtx, session: Doc<'sessions'>) {
  if (session.currentQuestionIndex == null) {
    return 0;
  }

  return session.currentQuestionIndex + 1;
}

async function createSessionQuestionSnapshot(
  ctx: MutationCtx,
  session: Doc<'sessions'>,
  sourceQuestion: Doc<'quizQuestions'>,
  questionIndex: number,
) {
  const now = Date.now();

  return ctx.db.insert('sessionQuestions', {
    sessionId: session._id,
    sourceQuestionId: sourceQuestion._id,
    questionIndex,
    prompt: sourceQuestion.prompt,
    options: sourceQuestion.options,
    correctOptionId: sourceQuestion.correctOptionId,
    points: sourceQuestion.points,
    status: 'open',
    openedAt: now,
    closedAt: null,
    revealedAt: null,
  });
}

async function touchParticipant(
  ctx: MutationCtx,
  participantId: Id<'sessionParticipants'>,
) {
  await ctx.db.patch('sessionParticipants', participantId, {
    lastSeenAt: Date.now(),
  });
}

export const createLobby = mutation({
  args: {
    quizId: v.id('quizzes'),
    revealMode: v.union(v.literal('per_question'), v.literal('final_only')),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireSignedInUser(ctx);
    const quiz = await ctx.db.get('quizzes', args.quizId);

    if (!quiz) {
      throw new Error('Quiz not found.');
    }

    if (quiz.ownerUserId !== userId) {
      throw new Error('You do not own this quiz.');
    }

    const activeSession = await getActiveSessionForQuiz(ctx.db, quiz._id);

    if (activeSession) {
      throw new Error('This quiz already has an active live session.');
    }

    const questions = await getQuizQuestions(ctx.db, quiz._id);
    const errors = getQuizValidationErrors(questions);

    if (errors.length > 0) {
      throw new Error(errors[0]);
    }

    const now = Date.now();
    const sessionId = await ctx.db.insert('sessions', {
      quizId: quiz._id,
      ownerUserId: userId,
      joinCode: 'PENDING',
      status: 'lobby',
      revealMode: args.revealMode,
      currentQuestionIndex: null,
      currentSessionQuestionId: null,
      createdAt: now,
      startedAt: null,
      completedAt: null,
    });
    const joinCode = await resolveUniqueJoinCode(ctx.db, sessionId);

    await ctx.db.patch('sessions', sessionId, { joinCode });

    return sessionId;
  },
});

export const getByJoinCode = query({
  args: {
    joinCode: v.string(),
  },
  handler: async (ctx, args) => {
    const joinCode = normalizeJoinCode(args.joinCode);
    const session = await getSessionByJoinCode(ctx.db, joinCode);

    if (!session) {
      return null;
    }

    const quiz = await ctx.db.get('quizzes', session.quizId);

    if (!quiz) {
      return null;
    }

    return {
      sessionId: session._id,
      title: quiz.title,
      joinCode: session.joinCode,
      status: session.status,
      revealMode: session.revealMode,
    };
  },
});

export const join = mutation({
  args: {
    joinCode: v.string(),
    guestName: v.optional(v.string()),
    guestKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const joinCode = normalizeJoinCode(args.joinCode);
    const session = await getSessionByJoinCode(ctx.db, joinCode);

    if (!session) {
      throw new Error('Session not found.');
    }

    if (session.status === 'completed') {
      throw new Error('This session has already ended.');
    }

    const identity = await resolveViewerIdentity(ctx, args.guestKey);
    const existing = await findParticipantByIdentity(
      ctx.db,
      session._id,
      identity,
    );

    if (existing) {
      await touchParticipant(ctx, existing._id);
      return existing._id;
    }

    const participants = await getSessionParticipants(ctx.db, session._id);
    const now = Date.now();

    if (identity.kind === 'user') {
      const displayName = getUniqueDisplayName(
        participants,
        identity.displayName,
      );

      return ctx.db.insert('sessionParticipants', {
        sessionId: session._id,
        userId: identity.userId,
        displayName,
        avatarUrl: identity.avatarUrl,
        score: 0,
        joinedAt: now,
        lastSeenAt: now,
      });
    }

    if (identity.kind !== 'guest') {
      throw new Error('Join as a guest or sign in with GitHub.');
    }

    const guestName = args.guestName?.trim() ?? '';

    if (guestName.length === 0) {
      throw new Error('Guest name is required.');
    }

    return ctx.db.insert('sessionParticipants', {
      sessionId: session._id,
      guestKey: identity.guestKey,
      displayName: getUniqueDisplayName(participants, guestName),
      avatarUrl: null,
      score: 0,
      joinedAt: now,
      lastSeenAt: now,
    });
  },
});

export const getHostView = query({
  args: {
    sessionId: v.id('sessions'),
  },
  handler: async (ctx, args) => {
    const { session } = await assertOwnedSession(ctx, args.sessionId);
    return buildHostView(ctx, session);
  },
});

export const getPlayerView = query({
  args: {
    joinCode: v.string(),
    guestKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const joinCode = normalizeJoinCode(args.joinCode);
    const session = await getSessionByJoinCode(ctx.db, joinCode);

    if (!session) {
      return null;
    }

    return buildPlayerView(ctx, session, args.guestKey);
  },
});

export const openNextQuestion = mutation({
  args: {
    sessionId: v.id('sessions'),
  },
  handler: async (ctx, args) => {
    const { session, quiz } = await assertOwnedSession(ctx, args.sessionId);

    if (session.status === 'completed') {
      throw new Error('This session is already completed.');
    }

    const sourceQuestions = await getQuizQuestions(ctx.db, quiz._id);
    const nextIndex = ensureQuestionCanAdvance(ctx, session);

    if (session.status === 'question_open') {
      const currentQuestion = await getCurrentSessionQuestion(ctx.db, session);

      if (!currentQuestion) {
        throw new Error('Current question not found.');
      }

      if (session.revealMode === 'per_question') {
        throw new Error('Reveal the current question before moving on.');
      }

      await scoreSessionQuestion(ctx.db, currentQuestion, false);
    }

    if (nextIndex >= sourceQuestions.length) {
      throw new Error('There are no more questions to open.');
    }

    const snapshotId = await createSessionQuestionSnapshot(
      ctx,
      session,
      sourceQuestions[nextIndex],
      nextIndex,
    );
    const now = Date.now();

    await ctx.db.patch('sessions', session._id, {
      status: 'question_open',
      currentQuestionIndex: nextIndex,
      currentSessionQuestionId: snapshotId,
      startedAt: session.startedAt ?? now,
    });
  },
});

export const submitAnswer = mutation({
  args: {
    sessionId: v.id('sessions'),
    sessionQuestionId: v.id('sessionQuestions'),
    optionId: v.string(),
    guestKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get('sessions', args.sessionId);

    if (!session) {
      throw new Error('Session not found.');
    }

    if (session.status !== 'question_open') {
      throw new Error('This question is no longer accepting answers.');
    }

    if (session.currentSessionQuestionId !== args.sessionQuestionId) {
      throw new Error('This is not the active question.');
    }

    const sessionQuestion = await ctx.db.get(
      'sessionQuestions',
      args.sessionQuestionId,
    );

    if (sessionQuestion?.sessionId !== session._id) {
      throw new Error('Question not found.');
    }

    if (!sessionQuestion.options.some(option => option.id === args.optionId)) {
      throw new Error('Invalid answer option.');
    }

    const identity = await resolveViewerIdentity(ctx, args.guestKey);
    const participant = await findParticipantByIdentity(
      ctx.db,
      session._id,
      identity,
    );

    if (!participant) {
      throw new Error('Join the session before answering.');
    }

    await touchParticipant(ctx, participant._id);

    const existing = await ctx.db
      .query('sessionAnswers')
      .withIndex('by_session_question_participant', q =>
        q
          .eq('sessionQuestionId', sessionQuestion._id)
          .eq('participantId', participant._id),
      )
      .unique();
    const now = Date.now();

    if (!existing) {
      return ctx.db.insert('sessionAnswers', {
        sessionId: session._id,
        sessionQuestionId: sessionQuestion._id,
        participantId: participant._id,
        selectedOptionId: args.optionId,
        firstAnsweredAt: now,
        updatedAt: now,
        lockedAt: null,
        isCorrect: null,
      });
    }

    if (existing.lockedAt) {
      throw new Error('This question is already locked.');
    }

    await ctx.db.patch('sessionAnswers', existing._id, {
      selectedOptionId: args.optionId,
      updatedAt: now,
    });

    return existing._id;
  },
});

export const revealCurrentQuestion = mutation({
  args: {
    sessionId: v.id('sessions'),
  },
  handler: async (ctx, args) => {
    const { session } = await assertOwnedSession(ctx, args.sessionId);

    if (session.revealMode !== 'per_question') {
      throw new Error('Reveal is only available in per-question mode.');
    }

    if (session.status !== 'question_open') {
      throw new Error('There is no open question to reveal.');
    }

    const currentQuestion = await getCurrentSessionQuestion(ctx.db, session);

    if (!currentQuestion) {
      throw new Error('Current question not found.');
    }

    await scoreSessionQuestion(ctx.db, currentQuestion, true);
    await ctx.db.patch('sessions', session._id, {
      status: 'question_reveal',
    });
  },
});

export const completeSession = mutation({
  args: {
    sessionId: v.id('sessions'),
  },
  handler: async (ctx, args) => {
    const { session } = await assertOwnedSession(ctx, args.sessionId);

    if (session.status === 'completed') {
      return;
    }

    if (session.status === 'question_open') {
      const currentQuestion = await getCurrentSessionQuestion(ctx.db, session);

      if (!currentQuestion) {
        throw new Error('Current question not found.');
      }

      await scoreSessionQuestion(
        ctx.db,
        currentQuestion,
        session.revealMode === 'per_question',
      );
    }

    await ctx.db.patch('sessions', session._id, {
      status: 'completed',
      completedAt: Date.now(),
    });
  },
});
