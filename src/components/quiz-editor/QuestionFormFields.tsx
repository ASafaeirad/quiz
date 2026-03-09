import { Button } from '#ui/Button/Button';
import { Text } from '#ui/Text/Text';

import type { QuestionDraft } from './types';

interface QuestionFormFieldsProps {
  draft: QuestionDraft;
  saveLabel: string;
  onAddOption: () => void;
  onPromptChange: (value: string) => void;
  onRemoveOption: (optionId: string) => void;
  onSave: () => void;
  onSetCorrectOption: (optionId: string) => void;
  onSetPoints: (points: number) => void;
  onUpdateOption: (optionId: string, value: string) => void;
}

export function QuestionFormFields({
  draft,
  saveLabel,
  onAddOption,
  onPromptChange,
  onRemoveOption,
  onSave,
  onSetCorrectOption,
  onSetPoints,
  onUpdateOption,
}: QuestionFormFieldsProps) {
  return (
    <>
      <textarea
        className="min-h-24 border border-border bg-background px-3 py-2 outline-none focus:border-primary"
        placeholder="Question prompt"
        value={draft.prompt}
        onChange={event => onPromptChange(event.target.value)}
      />

      <div className="grid gap-2">
        {draft.options.map((option, index) => (
          <div
            key={option.id}
            className="grid gap-2 border border-border p-3 sm:grid-cols-[auto_1fr_auto] sm:items-center"
          >
            <label className="flex items-center gap-2">
              <input
                checked={draft.correctOptionId === option.id}
                name={`correct-${draft.id ?? 'new'}`}
                type="radio"
                onChange={() => onSetCorrectOption(option.id)}
              />
              <Text size="sm" variant="muted">
                Correct
              </Text>
            </label>
            <input
              className="border border-border bg-background px-3 py-2 outline-none focus:border-primary"
              placeholder={`Option ${index + 1}`}
              value={option.label}
              onChange={event => onUpdateOption(option.id, event.target.value)}
            />
            <Button
              disabled={draft.options.length <= 2}
              onClick={() => onRemoveOption(option.id)}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button disabled={draft.options.length >= 6} onClick={onAddOption}>
          Add option
        </Button>
        <label className="flex items-center gap-2">
          <Text variant="muted">Points</Text>
          <input
            className="w-20 border border-border bg-background px-3 py-2 outline-none focus:border-primary"
            min={1}
            type="number"
            value={draft.points}
            onChange={event => onSetPoints(Number(event.target.value || 1))}
          />
        </label>
        <Button variant="primary" onClick={onSave}>
          {saveLabel}
        </Button>
      </div>
    </>
  );
}
