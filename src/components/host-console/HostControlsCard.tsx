import type { RevealMode, SessionStatus } from '#models/session';

import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

import { StatusRow } from './StatusRow';

interface HostControlsCardProps {
  answered: string;
  error: string | null;
  isLastQuestion: boolean;
  participantCount: number;
  revealMode: RevealMode;
  status: SessionStatus;
  onCompleteSession: () => void;
  onOpenNextQuestion: () => void;
  onRevealCurrentQuestion: () => void;
}

export function HostControlsCard({
  answered,
  error,
  isLastQuestion,
  participantCount,
  revealMode,
  status,
  onCompleteSession,
  onOpenNextQuestion,
  onRevealCurrentQuestion,
}: HostControlsCardProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Host controls</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <StatusRow label="Participants" value={String(participantCount)} />
        <StatusRow label="Answered" value={answered} />
        <StatusRow
          label="Reveal mode"
          value={
            revealMode === 'per_question'
              ? 'Reveal each question'
              : 'Final summary only'
          }
        />
        <div className="flex flex-wrap gap-2">
          {status === 'lobby' ? (
            <Button variant="primary" onClick={onOpenNextQuestion}>
              Open first question
            </Button>
          ) : null}

          {status === 'question_open' && revealMode === 'per_question' ? (
            <Button variant="primary" onClick={onRevealCurrentQuestion}>
              Reveal current question
            </Button>
          ) : null}

          {status === 'question_reveal' ? (
            isLastQuestion ? (
              <Button variant="primary" onClick={onCompleteSession}>
                Complete session
              </Button>
            ) : (
              <Button variant="primary" onClick={onOpenNextQuestion}>
                Open next question
              </Button>
            )
          ) : null}

          {status === 'question_open' && revealMode === 'final_only' ? (
            isLastQuestion ? (
              <Button variant="primary" onClick={onCompleteSession}>
                Complete session
              </Button>
            ) : (
              <Button variant="primary" onClick={onOpenNextQuestion}>
                Score and open next
              </Button>
            )
          ) : null}

          {status !== 'completed' ? (
            <Button variant="destructive-link" onClick={onCompleteSession}>
              End session now
            </Button>
          ) : null}
        </div>
        {error ? <Text variant="destructive">{error}</Text> : null}
      </CardContent>
    </Card>
  );
}
