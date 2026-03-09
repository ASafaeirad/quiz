import { v } from 'convex/values';

import type { Doc, Id } from './_generated/dataModel';
import type { DatabaseReader } from './_generated/server';

export const quizOptionInputValidator = v.object({
  id: v.string(),
  label: v.string(),
});

export const quizQuestionInputValidator = v.object({
  prompt: v.string(),
  options: v.array(quizOptionInputValidator),
  correctOptionId: v.string(),
  points: v.number(),
});

export interface NormalizedQuestionInput {
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  points: number;
}

export const getQuizQuestions = async (
  db: DatabaseReader,
  quizId: Id<'quizzes'>,
) => {
  const questions = await db
    .query('quizQuestions')
    .withIndex('by_quiz_position', query => query.eq('quizId', quizId))
    .collect();

  return questions.sort((left, right) => left.position - right.position);
};

export function normalizeQuestionInput(
  input: NormalizedQuestionInput,
): NormalizedQuestionInput {
  return {
    prompt: input.prompt.trim(),
    options: input.options.map(option => ({
      id: option.id.trim(),
      label: option.label.trim(),
    })),
    correctOptionId: input.correctOptionId.trim(),
    points: Number.isFinite(input.points) ? Math.trunc(input.points) : 0,
  };
}

export function validateQuestionInput(
  input: NormalizedQuestionInput,
): string[] {
  const errors: string[] = [];

  if (input.prompt.length === 0) {
    errors.push('Question prompt is required.');
  }

  if (input.options.length < 2 || input.options.length > 6) {
    errors.push('Each question must have between 2 and 6 options.');
  }

  const optionIds = new Set<string>();

  for (const option of input.options) {
    if (option.id.length === 0) {
      errors.push('Each option needs an id.');
    }

    if (optionIds.has(option.id)) {
      errors.push('Option ids must be unique within a question.');
    }

    optionIds.add(option.id);

    if (option.label.length === 0) {
      errors.push('Option labels cannot be empty.');
    }
  }

  if (!optionIds.has(input.correctOptionId)) {
    errors.push('A valid correct option is required.');
  }

  if (!Number.isInteger(input.points) || input.points < 1) {
    errors.push(
      'Question points must be an integer greater than or equal to 1.',
    );
  }

  return errors;
}

export function getQuizValidationErrors(
  questions: Doc<'quizQuestions'>[],
): string[] {
  if (questions.length === 0) {
    return ['Add at least one question before starting a session.'];
  }

  const errors: string[] = [];

  for (const [index, question] of questions.entries()) {
    const questionErrors = validateQuestionInput({
      prompt: question.prompt,
      options: question.options,
      correctOptionId: question.correctOptionId,
      points: question.points,
    });

    for (const error of questionErrors) {
      errors.push(`Question ${index + 1}: ${error}`);
    }
  }

  return errors;
}
