import type { ComponentProps } from 'react';

import { useAuthActions } from '@convex-dev/auth/react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AppShell } from '#components/AppShell';
import { Leaderboard } from '#components/Leaderboard';
import { QuestionSummaryCard } from '#components/QuestionSummaryCard';
import { api } from '#convex/api';
import {
  getOrCreateGuestKey,
  getStoredGuestName,
  storeGuestName,
} from '#lib/sessionIdentity';
import { Badge } from '#ui/Badge/Badge';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useState } from 'react';

import type { Id } from '../../convex/_generated/dataModel';

type SessionQuestionSummary = ComponentProps<
  typeof QuestionSummaryCard
>['question'];

type LeaderboardRows = ComponentProps<typeof Leaderboard>['rows'];

interface PlayerViewData {
  sessionId: Id<'sessions'>;
  joinCode: string;
  title: string;
  revealMode: 'final_only' | 'per_question';
  status: 'completed' | 'lobby' | 'question_open' | 'question_reveal';
  participantCount: number;
  answeredCount: number;
  participant: {
    displayName: string;
  } | null;
  currentQuestion: SessionQuestionSummary | null;
  summaryQuestions: SessionQuestionSummary[];
  leaderboard: LeaderboardRows;
}

export const Route = createFileRoute('/play/$joinCode')({
  component: PlayPage,
});

function PlayPage() {
  const { joinCode } = Route.useParams();
  const normalizedJoinCode = joinCode.toUpperCase();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signIn } = useAuthActions();
  const joinSession = useMutation(api.sessions.join);
  const submitAnswer = useMutation(api.sessions.submitAnswer);
  const [guestKey] = useState(() => getOrCreateGuestKey());
  const [guestName, setGuestName] = useState(() => getStoredGuestName());
  const [pendingOptionId, setPendingOptionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const view = useQuery(api.sessions.getPlayerView, {
    joinCode: normalizedJoinCode,
    guestKey,
  });

  useEffect(() => {
    setPendingOptionId(null);
  }, [view?.currentQuestion?.sessionQuestionId]);

  const handleJoin = useCallback(async () => {
    try {
      setError(null);
      await joinSession({
        joinCode: normalizedJoinCode,
        guestKey,
        guestName: isAuthenticated ? undefined : guestName.trim(),
      });

      if (!isAuthenticated) {
        storeGuestName(guestName.trim());
      }
    } catch (joinError) {
      setError(
        joinError instanceof Error
          ? joinError.message
          : 'Unable to join session.',
      );
    }
  }, [guestKey, guestName, isAuthenticated, joinSession, normalizedJoinCode]);

  const handleSelect = useCallback(
    async (optionId: string) => {
      if (!view?.currentQuestion) {
        return;
      }

      try {
        setError(null);
        setPendingOptionId(optionId);
        await submitAnswer({
          sessionId: view.sessionId,
          sessionQuestionId: view.currentQuestion.sessionQuestionId,
          optionId,
          guestKey,
        });
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : 'Unable to submit your answer.',
        );
      } finally {
        setPendingOptionId(null);
      }
    },
    [guestKey, submitAnswer, view],
  );

  if (view === undefined || isLoading) {
    return <LoadingState title="Loading session…" />;
  }

  if (view === null) {
    return (
      <AppShell
        eyebrow="Session"
        title={`Session ${normalizedJoinCode} not found`}
        description="Check the code and try again."
        actions={
          <Link to="/join">
            <Button>Try another code</Button>
          </Link>
        }
      >
        <Card>
          <CardContent>
            <Text variant="muted">
              The host may not have started this session yet, or the code may be
              incorrect.
            </Text>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const playerView = view as PlayerViewData;

  return (
    <AppShell
      eyebrow={`Join code ${playerView.joinCode}`}
      title={playerView.title}
      description="Votes stay private until the host reveals or completes the session."
      actions={
        playerView.participant ? (
          <Badge variant="primary">{playerView.participant.displayName}</Badge>
        ) : null
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <PlayerMainPanel
          error={error}
          guestName={guestName}
          isAuthenticated={isAuthenticated}
          pendingOptionId={pendingOptionId}
          view={playerView}
          onGuestNameChange={setGuestName}
          onJoin={handleJoin}
          onSelect={handleSelect}
          onSignIn={() => void signIn('github')}
        />

        <PlayerSidebar view={playerView} />
      </div>
    </AppShell>
  );
}

function PlayerMainPanel({
  error,
  guestName,
  isAuthenticated,
  pendingOptionId,
  view,
  onGuestNameChange,
  onJoin,
  onSelect,
  onSignIn,
}: {
  error: string | null;
  guestName: string;
  isAuthenticated: boolean;
  pendingOptionId: string | null;
  view: PlayerViewData;
  onGuestNameChange: (value: string) => void;
  onJoin: () => void;
  onSelect: (optionId: string) => void;
  onSignIn: () => void;
}) {
  return (
    <div className="grid gap-4">
      {!view.participant ? (
        <JoinGate
          error={error}
          guestName={guestName}
          isAuthenticated={isAuthenticated}
          joinCode={view.joinCode}
          onGuestNameChange={onGuestNameChange}
          onJoin={onJoin}
          onSignIn={onSignIn}
        />
      ) : view.status === 'lobby' ? (
        <LobbyCard
          participantCount={view.participantCount}
          title="Waiting for the host"
        />
      ) : view.status === 'question_open' && view.currentQuestion ? (
        <QuestionCard
          answeredCount={view.answeredCount}
          error={error}
          participantCount={view.participantCount}
          pendingOptionId={pendingOptionId}
          question={view.currentQuestion}
          onSelect={onSelect}
        />
      ) : view.status === 'question_reveal' && view.currentQuestion ? (
        <QuestionSummaryCard question={view.currentQuestion} />
      ) : view.status === 'completed' ? (
        <CompletedSessionSummary questions={view.summaryQuestions} />
      ) : (
        <LobbyCard
          participantCount={view.participantCount}
          title="Waiting for the next question"
        />
      )}
    </div>
  );
}

function PlayerSidebar({ view }: { view: PlayerViewData }) {
  return (
    <div className="grid gap-4">
      <LiveStatusCard
        answeredCount={view.answeredCount}
        participantCount={view.participantCount}
        revealMode={view.revealMode}
      />
      <ScoresSection leaderboard={view.leaderboard} />
    </div>
  );
}

function LiveStatusCard({
  answeredCount,
  participantCount,
  revealMode,
}: {
  answeredCount: number;
  participantCount: number;
  revealMode: PlayerViewData['revealMode'];
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h3">Live status</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <StatusRow label="Participants" value={String(participantCount)} />
        <StatusRow
          label="Answered"
          value={`${answeredCount}/${participantCount}`}
        />
        <StatusRow
          label="Mode"
          value={
            revealMode === 'per_question'
              ? 'Reveal each question'
              : 'Final summary only'
          }
        />
      </CardContent>
    </Card>
  );
}

function ScoresSection({ leaderboard }: { leaderboard: LeaderboardRows }) {
  if (leaderboard.length > 0) {
    return <Leaderboard rows={leaderboard} />;
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h3">Scores</Heading>
      </CardHeader>
      <CardContent>
        <Text variant="muted">
          Scores will appear after the host reveals a question or completes the
          session.
        </Text>
      </CardContent>
    </Card>
  );
}

function CompletedSessionSummary({
  questions,
}: {
  questions: SessionQuestionSummary[];
}) {
  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="border-b">
          <Heading level="h2">Final summary</Heading>
        </CardHeader>
        <CardContent>
          <Text variant="muted">
            The session is complete. Scores are frozen and reconnects will
            return to this summary.
          </Text>
        </CardContent>
      </Card>
      {questions.map(question => (
        <QuestionSummaryCard
          key={question.sessionQuestionId}
          question={question}
        />
      ))}
    </div>
  );
}

function JoinGate({
  error,
  guestName,
  isAuthenticated,
  joinCode,
  onGuestNameChange,
  onJoin,
  onSignIn,
}: {
  error: string | null;
  guestName: string;
  isAuthenticated: boolean;
  joinCode: string;
  onGuestNameChange: (value: string) => void;
  onJoin: () => void;
  onSignIn: () => void;
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Join session {joinCode}</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isAuthenticated ? (
          <>
            <Text variant="muted">
              You are signed in. Join with your GitHub profile.
            </Text>
            <Button variant="primary" onClick={() => onJoin()}>
              Join with GitHub
            </Button>
          </>
        ) : (
          <>
            <input
              className="border border-border bg-background px-3 py-2 outline-none focus:border-primary"
              placeholder="Your nickname"
              value={guestName}
              onChange={event => onGuestNameChange(event.target.value)}
            />
            <Button variant="primary" onClick={() => onJoin()}>
              Join as guest
            </Button>
            <div className="border border-border p-3">
              <Text variant="muted">
                Want a persistent identity? Sign in with GitHub instead.
              </Text>
              <Button className="mt-3" onClick={onSignIn}>
                Sign in with GitHub
              </Button>
            </div>
          </>
        )}
        {error ? <Text variant="destructive">{error}</Text> : null}
      </CardContent>
    </Card>
  );
}

function QuestionCard({
  answeredCount,
  error,
  participantCount,
  pendingOptionId,
  question,
  onSelect,
}: {
  answeredCount: number;
  error: string | null;
  participantCount: number;
  pendingOptionId: string | null;
  question: SessionQuestionSummary;
  onSelect: (optionId: string) => void;
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex flex-col gap-1">
          <Heading level="h2">
            Q{question.questionIndex + 1}. {question.prompt}
          </Heading>
          <Text variant="muted">
            {answeredCount}/{participantCount} participants have answered.
          </Text>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {question.options.map(option => {
          const isSelected = option.id === question.selectedOptionId;

          return (
            <button
              key={option.id}
              type="button"
              className={`cursor-pointer border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border hover:border-primary'
              }`}
              disabled={pendingOptionId !== null}
              onClick={() => onSelect(option.id)}
            >
              <div className="flex items-center justify-between gap-3">
                <Text weight="medium">{option.label}</Text>
                {isSelected ? <Badge variant="primary">Selected</Badge> : null}
                {pendingOptionId === option.id ? <Badge>Sending…</Badge> : null}
              </div>
            </button>
          );
        })}
        {error ? <Text variant="destructive">{error}</Text> : null}
      </CardContent>
    </Card>
  );
}

function LobbyCard({
  participantCount,
  title,
}: {
  participantCount: number;
  title: string;
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">{title}</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Text variant="muted">
          {participantCount} participant{participantCount === 1 ? '' : 's'}{' '}
          connected.
        </Text>
      </CardContent>
    </Card>
  );
}

function StatusRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border border-border p-3">
      <Text variant="muted">{label}</Text>
      <Text weight="medium">{value}</Text>
    </div>
  );
}

function LoadingState({ title }: { title: string }) {
  return (
    <AppShell title={title}>
      <Card>
        <CardContent>
          <Text variant="muted">Preparing realtime state…</Text>
        </CardContent>
      </Card>
    </AppShell>
  );
}
