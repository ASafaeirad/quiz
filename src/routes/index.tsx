import { useAuthActions } from '@convex-dev/auth/react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { AppShell } from '#components/AppShell';
import { Badge } from '#ui/Badge/Badge';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useConvexAuth } from 'convex/react';

export const Route = createFileRoute('/')({
  component: LandingPage,
});

function LandingPage() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();

  return (
    <AppShell
      eyebrow="Realtime Quiz"
      title="Host live quizzes with private voting and instant results"
      description="Create a quiz, start a live session, share a join code, and move the room question by question."
      actions={
        isLoading ? null : isAuthenticated ? (
          <>
            <Link to="/quizzes">
              <Button variant="primary">Open dashboard</Button>
            </Link>
            <Button onClick={() => void signOut()}>Sign out</Button>
          </>
        ) : (
          <Link to="/auth" search={{ redirect: '/quizzes' }}>
            <Button variant="primary">Sign in with GitHub</Button>
          </Link>
        )
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader className="border-b">
            <Heading level="h2">How it works</Heading>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <InfoCard
              badge="1"
              title="Build the quiz"
              description="Write single-choice questions, mark correct answers, and set the score for each round."
            />
            <InfoCard
              badge="2"
              title="Start the session"
              description="Choose reveal mode, share the join code or QR code, and watch the room fill in real time."
            />
            <InfoCard
              badge="3"
              title="Control the pace"
              description="Keep answers private while voting is open, reveal when ready, and finish with a ranked summary."
            />
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader className="border-b">
              <Heading level="h2">Create a quiz</Heading>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Text variant="muted">
                Quiz owners use GitHub auth so sessions have a clear host.
              </Text>
              <Link
                to={isAuthenticated ? '/quizzes' : '/auth'}
                search={isAuthenticated ? undefined : { redirect: '/quizzes' }}
              >
                <Button variant="primary" className="w-full">
                  {isAuthenticated ? 'Go to dashboard' : 'Sign in and create'}
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <Heading level="h2">Join a session</Heading>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Text variant="muted">
                Join by code, shared link, or QR. Guests can play without
                creating an account.
              </Text>
              <Link to="/join">
                <Button className="w-full">Join with a code</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function InfoCard({
  badge,
  description,
  title,
}: {
  badge: string;
  description: string;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-2 border border-border p-3">
      <Badge variant="primary">{badge}</Badge>
      <Heading level="h3">{title}</Heading>
      <Text variant="muted">{description}</Text>
    </div>
  );
}
