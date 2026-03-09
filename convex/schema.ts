import { authTables } from '@convex-dev/auth/server';
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const optionValidator = v.object({
  id: v.string(),
  label: v.string(),
});

const appTables = {
  quizzes: defineTable({
    ownerUserId: v.id('users'),
    title: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_owner', ['ownerUserId'])
    .index('by_owner_updated', ['ownerUserId', 'updatedAt']),
  quizQuestions: defineTable({
    quizId: v.id('quizzes'),
    position: v.number(),
    prompt: v.string(),
    options: v.array(optionValidator),
    correctOptionId: v.string(),
    points: v.number(),
    updatedAt: v.number(),
  }).index('by_quiz_position', ['quizId', 'position']),
  sessions: defineTable({
    quizId: v.id('quizzes'),
    ownerUserId: v.id('users'),
    joinCode: v.string(),
    status: v.union(
      v.literal('lobby'),
      v.literal('question_open'),
      v.literal('question_reveal'),
      v.literal('completed'),
    ),
    revealMode: v.union(v.literal('per_question'), v.literal('final_only')),
    currentQuestionIndex: v.nullable(v.number()),
    currentSessionQuestionId: v.nullable(v.id('sessionQuestions')),
    createdAt: v.number(),
    startedAt: v.nullable(v.number()),
    completedAt: v.nullable(v.number()),
  })
    .index('by_join_code', ['joinCode'])
    .index('by_quiz', ['quizId'])
    .index('by_owner', ['ownerUserId']),
  sessionQuestions: defineTable({
    sessionId: v.id('sessions'),
    sourceQuestionId: v.id('quizQuestions'),
    questionIndex: v.number(),
    prompt: v.string(),
    options: v.array(optionValidator),
    correctOptionId: v.string(),
    points: v.number(),
    status: v.union(
      v.literal('open'),
      v.literal('closed'),
      v.literal('revealed'),
    ),
    openedAt: v.number(),
    closedAt: v.nullable(v.number()),
    revealedAt: v.nullable(v.number()),
  })
    .index('by_session_question', ['sessionId', 'questionIndex'])
    .index('by_session_source', ['sessionId', 'sourceQuestionId'])
    .index('by_session', ['sessionId']),
  sessionParticipants: defineTable({
    sessionId: v.id('sessions'),
    userId: v.optional(v.id('users')),
    guestKey: v.optional(v.string()),
    displayName: v.string(),
    avatarUrl: v.nullable(v.string()),
    score: v.number(),
    joinedAt: v.number(),
    lastSeenAt: v.number(),
  })
    .index('by_session', ['sessionId'])
    .index('by_session_user', ['sessionId', 'userId'])
    .index('by_session_guest', ['sessionId', 'guestKey']),
  sessionAnswers: defineTable({
    sessionId: v.id('sessions'),
    sessionQuestionId: v.id('sessionQuestions'),
    participantId: v.id('sessionParticipants'),
    selectedOptionId: v.string(),
    firstAnsweredAt: v.number(),
    updatedAt: v.number(),
    lockedAt: v.nullable(v.number()),
    isCorrect: v.nullable(v.boolean()),
  })
    .index('by_session_question', ['sessionQuestionId'])
    .index('by_session_question_participant', [
      'sessionQuestionId',
      'participantId',
    ])
    .index('by_session_participant', ['sessionId', 'participantId']),
};

const profileTables = {
  profiles: defineTable({
    name: v.string(),
    experience: v.number(),
    userId: v.id('users'),
    avatar: v.nullable(v.string()),
  }).index('by_user', ['userId']),
};

export default defineSchema({
  ...authTables,
  ...appTables,
  ...profileTables,
});
