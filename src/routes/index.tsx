import { useAuthActions } from '@convex-dev/auth/react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Header } from '#components/Header';
import { api } from '#convex/api';
import { Badge } from '#ui/Badge/Badge';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useConvexAuth, useQuery } from 'convex/react';
import { useState } from 'react';

import { Input } from '../lib/form/TextField';

export const Route = createFileRoute('/')({
  component: LandingPage,
});

export const QuizList = ({ onCreate }: { onCreate?: () => void }) => {
  const quizzes = useQuery(api.quizzes.listMine);

  return quizzes === undefined ? (
    <Card>
      <CardContent>
        <Text variant="muted">Loading quizzes…</Text>
      </CardContent>
    </Card>
  ) : quizzes.length === 0 ? (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">No quizzes yet</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Text variant="muted">
          Start with a single quiz and build questions as you go.
        </Text>
        <Button variant="primary" onClick={onCreate}>
          Create your first quiz
        </Button>
      </CardContent>
    </Card>
  ) : (
    quizzes.map(quiz => (
      <Card key={quiz._id}>
        <CardHeader className="border-b">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-1">
              <Heading level="h2">{quiz.title}</Heading>
              <Text variant="muted">
                {quiz.questionCount} question
                {quiz.questionCount === 1 ? '' : 's'}
              </Text>
            </div>
            {quiz.activeSession ? (
              <Badge variant="primary">Live session active</Badge>
            ) : quiz.validationErrors.length === 0 ? (
              <Badge>Ready to host</Badge>
            ) : (
              <Badge>Needs edits</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {quiz.validationErrors.length > 0 ? (
            <div className="flex flex-col gap-1 border border-border p-3">
              {quiz.validationErrors.map(errorItem => (
                <Text key={errorItem} size="sm" variant="muted">
                  {errorItem}
                </Text>
              ))}
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Link to="/quizzes/$quizId" params={{ quizId: quiz._id }}>
              <Button variant="primary">Edit quiz</Button>
            </Link>
            {quiz.activeSession ? (
              <Link
                to="/sessions/$sessionId/host"
                params={{ sessionId: quiz.activeSession.sessionId }}
              >
                <Button>Open host console</Button>
              </Link>
            ) : null}
          </div>
        </CardContent>
      </Card>
    ))
  );
};

function LandingPage() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signIn, signOut } = useAuthActions();

  return (
    <>
      <Button
        variant="default"
        disabled={isLoading}
        onClick={() => {
          if (isAuthenticated) return signOut();
          return signIn('github');
        }}
      >
        {isAuthenticated ? 'Sign out' : isLoading ? 'Loading…' : 'Sign in'}
      </Button>
      <Header
        eyebrow="Realtime Quiz"
        title="Host live quizzes with private voting and instant results"
        description="Create a quiz, start a live session, share a join code, and move the room question by question."
      />

      {isAuthenticated && (
        <Card>
          <CardHeader className="border-b">
            <Heading level="h2">Host a quiz</Heading>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <QuizList />
          </CardContent>
        </Card>
      )}
      <JoinCard />
    </>
  );
}

function JoinCard() {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');

  const onSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = joinCode
      .trim()
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '');

    if (code.length === 0) {
      return;
    }

    void navigate({ to: '/play/$joinCode', params: { joinCode: code } });
  };

  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Join by code</Heading>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={onSubmit}>
          <Input
            maxLength={6}
            placeholder="ABC123"
            value={joinCode}
            onChange={event => setJoinCode(event.target.value)}
          />
          <Text variant="muted">
            Codes are six characters long and can be shared in person, by link,
            or by QR.
          </Text>
          <Button type="submit" variant="primary">
            Join session
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
