import { useAuthActions } from '@convex-dev/auth/react';
import { createFileRoute, Navigate } from '@tanstack/react-router';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useConvexAuth } from 'convex/react';

export const Route = createFileRoute('/auth')({
  validateSearch: search => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  component: AuthForm,
});

function AuthForm() {
  const { signIn } = useAuthActions();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { redirect } = Route.useSearch();
  const signInGitHub = () => void signIn('github');

  if (isLoading) {
    return <div>Loading…</div>;
  }

  if (isAuthenticated) {
    return <Navigate to={redirect ?? '/quizzes'} />;
  }

  return (
    <div className="noise flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="border-b">
          <Heading level="h1">Sign in to host quizzes</Heading>
          <Text variant="muted">
            Owners use GitHub sign-in. Participants can still join live sessions
            as guests.
          </Text>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Button variant="primary" onClick={signInGitHub}>
            Sign in with GitHub
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
