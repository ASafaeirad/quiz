export type RevealMode = 'final_only' | 'per_question';
export type SessionStatus =
  | 'completed'
  | 'lobby'
  | 'question_open'
  | 'question_reveal';
export type SessionQuestionStatus = 'closed' | 'open' | 'revealed';

export interface LeaderboardRow {
  participantId: string;
  displayName: string;
  avatarUrl: string | null;
  score: number;
  isCurrentParticipant: boolean;
}

export interface SessionQuestionOptionSummary {
  id: string;
  label: string;
  count: number | null;
  isCorrect: boolean | null;
}

export interface SessionQuestionSummary {
  sessionQuestionId: string;
  questionIndex: number;
  prompt: string;
  points: number;
  status: SessionQuestionStatus;
  options: SessionQuestionOptionSummary[];
  answeredCount: number;
  correctOptionId: string | null;
  selectedOptionId: string | null;
  isCorrect: boolean | null;
}
