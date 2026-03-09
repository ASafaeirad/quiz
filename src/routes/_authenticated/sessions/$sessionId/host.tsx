import { createFileRoute, Link } from '@tanstack/react-router';
import { AppShell } from '#components/AppShell';
import { CompletedSummarySection } from '#components/host-console/CompletedSummarySection';
import { CurrentQuestionCard } from '#components/host-console/CurrentQuestionCard';
import { HostControlsCard } from '#components/host-console/HostControlsCard';
import { JoinDetailsCard } from '#components/host-console/JoinDetailsCard';
import { LobbyCard } from '#components/host-console/LobbyCard';
import { Leaderboard } from '#components/Leaderboard';
import { QrCode } from '#components/QrCode';
import { api } from '#convex/api';
import { Button } from '#ui/Button/Button';
import { Card, CardContent } from '#ui/Card/Card';
import { Text } from '#ui/Text/Text';
import { useMutation, useQuery } from 'convex/react';
import { useState } from 'react';

import type { Id } from '../../../../../convex/_generated/dataModel';

export const Route = createFileRoute(
  '/_authenticated/sessions/$sessionId/host',
)({
  component: HostConsolePage,
});

function HostConsolePage() {
  const { sessionId: rawSessionId } = Route.useParams();
  const sessionId = rawSessionId as Id<'sessions'>;
  const view = useQuery(api.sessions.getHostView, { sessionId });
  const openNextQuestion = useMutation(api.sessions.openNextQuestion);
  const revealCurrentQuestion = useMutation(api.sessions.revealCurrentQuestion);
  const completeSession = useMutation(api.sessions.completeSession);
  const [error, setError] = useState<string | null>(null);

  const mutate = async (task: () => Promise<unknown>) => {
    try {
      setError(null);
      await task();
    } catch (mutationError) {
      setError(
        mutationError instanceof Error
          ? mutationError.message
          : 'Unable to update session state.',
      );
    }
  };

  if (view === undefined) {
    return (
      <AppShell title="Loading host console…">
        <Card>
          <CardContent>
            <Text variant="muted">Connecting to the live session…</Text>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const isLastQuestion =
    view.currentQuestion?.questionIndex === view.totalQuestions - 1;
  const joinUrl = `${window.location.origin}/play/${view.joinCode}`;
  const answered = view.currentQuestion
    ? `${view.currentQuestion.answeredCount}/${view.participantCount}`
    : '0/0';

  return (
    <AppShell
      eyebrow={`Live session ${view.joinCode}`}
      title={view.title}
      description="Advance the room manually. Answered counts update live while votes stay private."
      actions={
        <>
          <Link to="/quizzes/$quizId" params={{ quizId: view.quizId }}>
            <Button>Back to editor</Button>
          </Link>
          <Button
            onClick={() => void navigator.clipboard.writeText(view.joinCode)}
          >
            Copy code
          </Button>
        </>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="grid gap-4">
          <HostControlsCard
            answered={answered}
            error={error}
            isLastQuestion={isLastQuestion}
            participantCount={view.participantCount}
            revealMode={view.revealMode}
            status={view.status}
            onCompleteSession={() =>
              void mutate(() => completeSession({ sessionId }))
            }
            onOpenNextQuestion={() =>
              void mutate(() => openNextQuestion({ sessionId }))
            }
            onRevealCurrentQuestion={() =>
              void mutate(() => revealCurrentQuestion({ sessionId }))
            }
          />

          <JoinDetailsCard joinCode={view.joinCode} joinUrl={joinUrl} />

          <QrCode label="Scan to join" value={joinUrl} />
        </div>

        <div className="grid gap-4">
          {view.status === 'lobby' ? <LobbyCard /> : null}

          {view.currentQuestion ? (
            <CurrentQuestionCard
              participantCount={view.participantCount}
              question={view.currentQuestion}
              status={view.status}
            />
          ) : null}

          {view.leaderboard.length > 0 ? (
            <Leaderboard rows={view.leaderboard} />
          ) : null}

          {view.status === 'completed' ? (
            <CompletedSummarySection questions={view.summaryQuestions} />
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
