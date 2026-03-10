import { useAuthActions } from '@convex-dev/auth/react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Header } from '#components/Header';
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
    <>
      <Header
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
      />

      <div className="flex flex-row gap-6">
        <Card className="flex-1">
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

        <Card className="flex-1">
          <CardHeader className="border-b">
            <Heading level="h2">Join a session</Heading>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Text variant="muted">
              Join by code, shared link, or QR. Guests can play without creating
              an account.
            </Text>
            <Link to="/join">
              <Button className="w-full">Join with a code</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
