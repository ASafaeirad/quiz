export type HostSessionStatus =
  | 'completed'
  | 'lobby'
  | 'question_open'
  | 'question_reveal';

export type RevealMode = 'final_only' | 'per_question';

export interface HostOption {
  id: string;
  label: string;
}

export interface HostQuestionSummary {
  sessionQuestionId: string;
  questionIndex: number;
  prompt: string;
  answeredCount: number;
  options: HostOption[];
  correctOptionId: string;
}

export interface HostViewModel {
  quizId: string;
  title: string;
  joinCode: string;
  participantCount: number;
  revealMode: RevealMode;
  status: HostSessionStatus;
  totalQuestions: number;
  currentQuestion: HostQuestionSummary | null;
  leaderboard: { participantId: string; displayName: string; score: number }[];
  summaryQuestions: HostQuestionSummary[];
}
