export interface QuizOption {
  id: string;
  label: string;
}

export interface QuizQuestionDraft {
  prompt: string;
  options: QuizOption[];
  correctOptionId: string;
  points: number;
}

export interface QuizValidationResult {
  isValid: boolean;
  errors: string[];
}
