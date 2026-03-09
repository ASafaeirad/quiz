export interface QuestionDraft {
  id?: string;
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  points: number;
}

export function createDefaultQuestion(): QuestionDraft {
  const firstId = crypto.randomUUID();
  const secondId = crypto.randomUUID();

  return {
    prompt: '',
    options: [
      { id: firstId, label: '' },
      { id: secondId, label: '' },
    ],
    correctOptionId: firstId,
    points: 1,
  };
}
