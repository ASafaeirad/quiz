import { api } from '#convex/api';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useMutation } from 'convex/react';
import { useState } from 'react';

import type { Id } from '../../../convex/_generated/dataModel';
import type { QuestionDraft } from './types';

import { QuestionFormFields } from './QuestionFormFields';
import { createDefaultQuestion } from './types';

interface BaseQuestionEditorCardProps {
  canDelete: boolean;
  canMove: boolean;
  isFirst: boolean;
  isLast: boolean;
  onDeleteBlocked: boolean;
  onMoveDown?: () => void;
  onMoveUp?: () => void;
  question: QuestionDraft;
  questionNumber: number;
  quizId: Id<'quizzes'>;
}

interface QuestionEditorCardProps extends BaseQuestionEditorCardProps {
  createMode?: boolean;
}

interface QuestionCardHeaderProps {
  canDelete: boolean;
  canMove: boolean;
  createMode: boolean;
  isFirst: boolean;
  isLast: boolean;
  questionNumber: number;
  onDelete: () => void;
  onMoveDown?: () => void;
  onMoveUp?: () => void;
}

function QuestionCardHeader({
  canDelete,
  canMove,
  createMode,
  isFirst,
  isLast,
  questionNumber,
  onDelete,
  onMoveDown,
  onMoveUp,
}: QuestionCardHeaderProps) {
  return (
    <CardHeader className="border-b">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <Heading level="h2">
          {createMode ? 'Add a question' : `Question ${questionNumber}`}
        </Heading>
        {!createMode ? (
          <div className="flex flex-wrap gap-2">
            <Button disabled={!canMove || isFirst} onClick={onMoveUp}>
              Move up
            </Button>
            <Button disabled={!canMove || isLast} onClick={onMoveDown}>
              Move down
            </Button>
            <Button
              disabled={!canDelete}
              variant="destructive"
              onClick={onDelete}
            >
              Delete
            </Button>
          </div>
        ) : null}
      </div>
    </CardHeader>
  );
}

function useQuestionDraft(initialQuestion: QuestionDraft) {
  const [draft, setDraft] = useState(initialQuestion);

  const setPrompt = (prompt: string) => {
    setDraft(current => ({ ...current, prompt }));
  };

  const updateOption = (optionId: string, nextLabel: string) => {
    setDraft(current => ({
      ...current,
      options: current.options.map(option =>
        option.id === optionId ? { ...option, label: nextLabel } : option,
      ),
    }));
  };

  const addOption = () => {
    setDraft(current => {
      if (current.options.length >= 6) {
        return current;
      }

      const nextId = crypto.randomUUID();
      return {
        ...current,
        options: [...current.options, { id: nextId, label: '' }],
      };
    });
  };

  const removeOption = (optionId: string) => {
    setDraft(current => {
      if (current.options.length <= 2) {
        return current;
      }

      const nextOptions = current.options.filter(
        option => option.id !== optionId,
      );
      const nextCorrectOptionId =
        current.correctOptionId === optionId
          ? (nextOptions[0]?.id ?? '')
          : current.correctOptionId;

      return {
        ...current,
        options: nextOptions,
        correctOptionId: nextCorrectOptionId,
      };
    });
  };

  const setCorrectOption = (optionId: string) => {
    setDraft(current => ({
      ...current,
      correctOptionId: optionId,
    }));
  };

  const setPoints = (points: number) => {
    setDraft(current => ({ ...current, points }));
  };

  return {
    draft,
    setDraft,
    setPrompt,
    updateOption,
    addOption,
    removeOption,
    setCorrectOption,
    setPoints,
  };
}

function ExistingQuestionEditorCard(props: BaseQuestionEditorCardProps) {
  const {
    canDelete,
    canMove,
    isFirst,
    isLast,
    onDeleteBlocked,
    onMoveDown,
    onMoveUp,
    question,
    questionNumber,
    quizId,
  } = props;
  const upsertQuestion = useMutation(api.quizzes.upsertQuestion);
  const deleteQuestion = useMutation(api.quizzes.deleteQuestion);
  const [error, setError] = useState<string | null>(null);
  const {
    draft,
    setPrompt,
    updateOption,
    addOption,
    removeOption,
    setCorrectOption,
    setPoints,
  } = useQuestionDraft(question);

  const handleSave = async () => {
    try {
      setError(null);
      await upsertQuestion({
        quizId,
        questionId: draft.id as Id<'quizQuestions'> | undefined,
        prompt: draft.prompt,
        options: draft.options,
        correctOptionId: draft.correctOptionId,
        points: draft.points,
      });
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save question.',
      );
    }
  };

  const handleDelete = async () => {
    if (!draft.id) {
      return;
    }

    try {
      setError(null);
      await deleteQuestion({
        quizId,
        questionId: draft.id as Id<'quizQuestions'>,
      });
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Unable to delete question.',
      );
    }
  };

  return (
    <Card>
      <QuestionCardHeader
        canDelete={canDelete}
        canMove={canMove}
        createMode={false}
        isFirst={isFirst}
        isLast={isLast}
        questionNumber={questionNumber}
        onDelete={() => void handleDelete()}
        onMoveDown={onMoveDown}
        onMoveUp={onMoveUp}
      />
      <CardContent className="flex flex-col gap-3">
        <QuestionFormFields
          draft={draft}
          saveLabel="Save question"
          onAddOption={addOption}
          onPromptChange={setPrompt}
          onRemoveOption={removeOption}
          onSave={() => void handleSave()}
          onSetCorrectOption={setCorrectOption}
          onSetPoints={setPoints}
          onUpdateOption={updateOption}
        />
        {onDeleteBlocked ? (
          <Text size="sm" variant="muted">
            A live session is active, so structure changes are locked.
          </Text>
        ) : null}
        {error ? <Text variant="destructive">{error}</Text> : null}
      </CardContent>
    </Card>
  );
}

function CreateQuestionEditorCard({
  onDeleteBlocked,
  question,
  questionNumber,
  quizId,
}: BaseQuestionEditorCardProps) {
  const upsertQuestion = useMutation(api.quizzes.upsertQuestion);
  const [error, setError] = useState<string | null>(null);
  const {
    draft,
    setDraft,
    setPrompt,
    updateOption,
    addOption,
    removeOption,
    setCorrectOption,
    setPoints,
  } = useQuestionDraft(question);

  const handleSave = async () => {
    try {
      setError(null);
      await upsertQuestion({
        quizId,
        questionId: undefined,
        prompt: draft.prompt,
        options: draft.options,
        correctOptionId: draft.correctOptionId,
        points: draft.points,
      });

      setDraft(createDefaultQuestion());
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Unable to save question.',
      );
    }
  };

  return (
    <Card>
      <QuestionCardHeader
        canDelete={false}
        canMove={false}
        createMode
        isFirst={false}
        isLast={false}
        questionNumber={questionNumber}
        onDelete={() => undefined}
      />
      <CardContent className="flex flex-col gap-3">
        <QuestionFormFields
          draft={draft}
          saveLabel="Add question"
          onAddOption={addOption}
          onPromptChange={setPrompt}
          onRemoveOption={removeOption}
          onSave={() => void handleSave()}
          onSetCorrectOption={setCorrectOption}
          onSetPoints={setPoints}
          onUpdateOption={updateOption}
        />
        {onDeleteBlocked ? (
          <Text size="sm" variant="muted">
            A live session is active, so structure changes are locked.
          </Text>
        ) : null}
        {error ? <Text variant="destructive">{error}</Text> : null}
      </CardContent>
    </Card>
  );
}

export function QuestionEditorCard({
  createMode = false,
  ...props
}: QuestionEditorCardProps) {
  if (createMode) {
    return <CreateQuestionEditorCard {...props} />;
  }

  return <ExistingQuestionEditorCard {...props} />;
}
