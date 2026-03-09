import type { Doc, Id } from './_generated/dataModel';
import type { DatabaseReader, DatabaseWriter } from './_generated/server';

const JOIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeJoinCode(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '');
}

export function isActiveSessionStatus(
  status: Doc<'sessions'>['status'],
): boolean {
  return status !== 'completed';
}

export async function getActiveSessionForQuiz(
  db: DatabaseReader,
  quizId: Id<'quizzes'>,
) {
  const sessions = await db
    .query('sessions')
    .withIndex('by_quiz', query => query.eq('quizId', quizId))
    .collect();

  return (
    sessions.find(session => isActiveSessionStatus(session.status)) ?? null
  );
}

export async function getSessionByJoinCode(
  db: DatabaseReader,
  joinCode: string,
) {
  return db
    .query('sessions')
    .withIndex('by_join_code', query => query.eq('joinCode', joinCode))
    .unique();
}

export async function getSessionQuestions(
  db: DatabaseReader,
  sessionId: Id<'sessions'>,
) {
  const questions = await db
    .query('sessionQuestions')
    .withIndex('by_session_question', query => query.eq('sessionId', sessionId))
    .collect();

  return questions.sort(
    (left, right) => left.questionIndex - right.questionIndex,
  );
}

export async function getCurrentSessionQuestion(
  db: DatabaseReader,
  session: Doc<'sessions'>,
) {
  if (!session.currentSessionQuestionId) return null;
  return db.get('sessionQuestions', session.currentSessionQuestionId);
}

export async function getSessionParticipants(
  db: DatabaseReader,
  sessionId: Id<'sessions'>,
) {
  const participants = await db
    .query('sessionParticipants')
    .withIndex('by_session', query => query.eq('sessionId', sessionId))
    .collect();

  return participants.sort((left, right) => {
    if (right.score !== left.score) return right.score - left.score;
    return left.displayName.localeCompare(right.displayName);
  });
}

export async function getAnswersForSessionQuestion(
  db: DatabaseReader,
  sessionQuestionId: Id<'sessionQuestions'>,
) {
  return db
    .query('sessionAnswers')
    .withIndex('by_session_question', query =>
      query.eq('sessionQuestionId', sessionQuestionId),
    )
    .collect();
}

export async function resolveUniqueJoinCode(
  db: DatabaseReader,
  seed: string,
): Promise<string> {
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const code = deriveJoinCode(seed, attempt);
    const existing = await getSessionByJoinCode(db, code);

    if (!existing) {
      return code;
    }
  }

  throw new Error('Unable to generate a unique join code.');
}

function deriveJoinCode(seed: string, attempt: number): string {
  let hash = 2166136261;
  const fullSeed = `${seed}:${attempt}`;

  for (const character of fullSeed) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }

  let result = '';
  let current = hash >>> 0;

  while (result.length < 6) {
    current = Math.imul(current ^ result.length, 2246822519) >>> 0;
    result += JOIN_CODE_ALPHABET[current % JOIN_CODE_ALPHABET.length];
  }

  return result;
}

export function getOptionCounts(
  question: Pick<Doc<'sessionQuestions'>, 'correctOptionId' | 'options'>,
  answers: Doc<'sessionAnswers'>[],
) {
  const counts = new Map(question.options.map(option => [option.id, 0]));

  for (const answer of answers) {
    counts.set(
      answer.selectedOptionId,
      (counts.get(answer.selectedOptionId) ?? 0) + 1,
    );
  }

  return question.options.map(option => ({
    ...option,
    count: counts.get(option.id) ?? 0,
    isCorrect: option.id === question.correctOptionId,
  }));
}

export async function findParticipantByIdentity(
  db: DatabaseReader,
  sessionId: Id<'sessions'>,
  identity:
    | { kind: 'guest'; guestKey: string }
    | { kind: 'none' }
    | { kind: 'user'; userId: Id<'users'> },
) {
  if (identity.kind === 'user') {
    return db
      .query('sessionParticipants')
      .withIndex('by_session_user', query =>
        query.eq('sessionId', sessionId).eq('userId', identity.userId),
      )
      .unique();
  }

  if (identity.kind === 'guest') {
    return db
      .query('sessionParticipants')
      .withIndex('by_session_guest', query =>
        query.eq('sessionId', sessionId).eq('guestKey', identity.guestKey),
      )
      .unique();
  }

  return null;
}

export function getUniqueDisplayName(
  participants: Doc<'sessionParticipants'>[],
  requestedName: string,
  excludeParticipantId?: Id<'sessionParticipants'>,
) {
  const trimmed = requestedName.trim();

  if (trimmed.length === 0) {
    throw new Error('Display name is required.');
  }

  const names = new Set(
    participants
      .filter(participant => participant._id !== excludeParticipantId)
      .map(participant => participant.displayName),
  );

  if (!names.has(trimmed)) {
    return trimmed;
  }

  let suffix = 2;

  while (names.has(`${trimmed} (${suffix})`)) {
    suffix += 1;
  }

  return `${trimmed} (${suffix})`;
}

export async function scoreSessionQuestion(
  ctx: DatabaseWriter,
  sessionQuestion: Doc<'sessionQuestions'>,
  reveal: boolean,
) {
  if (sessionQuestion.status !== 'open') {
    return;
  }

  const now = Date.now();
  const answers = await getAnswersForSessionQuestion(ctx, sessionQuestion._id);

  for (const answer of answers) {
    const isCorrect =
      answer.selectedOptionId === sessionQuestion.correctOptionId;
    await ctx.patch('sessionAnswers', answer._id, {
      isCorrect,
      lockedAt: now,
    });

    if (!isCorrect) {
      continue;
    }

    const participant = await ctx.get(
      'sessionParticipants',
      answer.participantId,
    );

    if (!participant) {
      continue;
    }

    await ctx.patch('sessionParticipants', participant._id, {
      score: participant.score + sessionQuestion.points,
      lastSeenAt: now,
    });
  }

  await ctx.patch('sessionQuestions', sessionQuestion._id, {
    status: reveal ? 'revealed' : 'closed',
    closedAt: now,
    revealedAt: reveal ? now : sessionQuestion.revealedAt,
  });
}
