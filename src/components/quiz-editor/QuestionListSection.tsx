import type { Id } from '../../../convex/_generated/dataModel';

import { QuestionEditorCard } from './QuestionEditorCard';
import { createDefaultQuestion } from './types';

interface QuestionListItem {
  _id: string;
  correctOptionId: string;
  options: { id: string; label: string }[];
  points: number;
  prompt: string;
}

interface QuestionListSectionProps {
  hasActiveSession: boolean;
  questions: QuestionListItem[];
  quizId: Id<'quizzes'>;
  onMoveQuestion: (questionId: string, direction: -1 | 1) => void;
}

export function QuestionListSection({
  hasActiveSession,
  questions,
  quizId,
  onMoveQuestion,
}: QuestionListSectionProps) {
  return (
    <>
      {questions.map((question, index) => (
        <QuestionEditorCard
          key={question._id}
          canDelete={!hasActiveSession}
          canMove={!hasActiveSession}
          isFirst={index === 0}
          isLast={index === questions.length - 1}
          question={{
            id: question._id,
            prompt: question.prompt,
            options: question.options,
            correctOptionId: question.correctOptionId,
            points: question.points,
          }}
          questionNumber={index + 1}
          quizId={quizId}
          onDeleteBlocked={hasActiveSession}
          onMoveDown={() => onMoveQuestion(question._id, 1)}
          onMoveUp={() => onMoveQuestion(question._id, -1)}
        />
      ))}

      <QuestionEditorCard
        canDelete={false}
        canMove={false}
        createMode
        isFirst={false}
        isLast={false}
        onDeleteBlocked={hasActiveSession}
        question={createDefaultQuestion()}
        questionNumber={questions.length + 1}
        quizId={quizId}
      />
    </>
  );
}
