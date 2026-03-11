import { Link } from '@tanstack/react-router';
import { Badge } from '#ui/Badge/Badge';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

import { Input } from '../../lib/form/TextField';

interface ActiveSessionSummary {
  joinCode: string;
  sessionId: string;
}

interface LiveSessionCardProps {
  activeSession?: ActiveSessionSummary | null;
  canCreate: boolean;
  revealMode: 'final_only' | 'per_question';
  sessionError: string | null;
  onCreateSession: () => void;
  onRevealModeChange: (mode: 'final_only' | 'per_question') => void;
}

export function LiveSessionCard({
  activeSession,
  canCreate,
  revealMode,
  sessionError,
  onCreateSession,
  onRevealModeChange,
}: LiveSessionCardProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Start live session</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {activeSession ? (
          <>
            <Badge variant="primary">
              Session {activeSession.joinCode} is live
            </Badge>
            <Text variant="muted">
              Question creation, deletion, and reordering are locked until the
              session is completed.
            </Text>
            <Link
              to="/sessions/$sessionId/host"
              params={{ sessionId: activeSession.sessionId }}
            >
              <Button variant="primary">Open host console</Button>
            </Link>
          </>
        ) : (
          <>
            <label className="flex items-center gap-2 border border-border p-3">
              <Input
                aria-label="Reveal after each question"
                checked={revealMode === 'per_question'}
                name="revealMode"
                type="radio"
                onChange={() => onRevealModeChange('per_question')}
              />
              <div className="flex flex-col">
                <Text weight="medium">Reveal after each question</Text>
                <Text size="sm" variant="muted">
                  Show correctness and updated scores before the next question
                  starts.
                </Text>
              </div>
            </label>
            <label className="flex items-center gap-2 border border-border p-3">
              <Input
                aria-label="Hide results until the end"
                checked={revealMode === 'final_only'}
                name="revealMode"
                type="radio"
                onChange={() => onRevealModeChange('final_only')}
              />
              <div className="flex flex-col">
                <Text weight="medium">Hide results until the end</Text>
                <Text size="sm" variant="muted">
                  Move straight through the questions and reveal everything only
                  in the final summary.
                </Text>
              </div>
            </label>
            <Button
              variant="primary"
              disabled={!canCreate}
              onClick={onCreateSession}
            >
              Create live session
            </Button>
          </>
        )}
        {sessionError ? (
          <Text variant="destructive">{sessionError}</Text>
        ) : null}
      </CardContent>
    </Card>
  );
}
