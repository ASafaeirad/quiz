import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Header } from '#components/Header';
import { api } from '#convex/api';
import { Badge } from '#ui/Badge/Badge';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useMutation, useQuery } from 'convex/react';
import { useState } from 'react';

export const Route = createFileRoute('/_authenticated/quizzes/')({
  component: QuizListPage,
});

function QuizListPage() {
  const navigate = useNavigate();
  const quizzes = useQuery(api.quizzes.listMine);
  const createQuiz = useMutation(api.quizzes.create);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    try {
      setError(null);
      const quizId = await createQuiz({ title: 'Untitled quiz' });
      await navigate({ to: '/quizzes/$quizId', params: { quizId } });
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : 'Unable to create quiz.',
      );
    }
  };

  return (
    <>
      <Header
        eyebrow="Dashboard"
        title="Your quizzes"
        description="Create a quiz, edit its questions, and start a single live session when it is ready."
        actions={
          <Button variant="primary" onClick={() => void handleCreate()}>
            New quiz
          </Button>
        }
      />
      {error ? <Text variant="destructive">{error}</Text> : null}
      <div className="grid gap-4">
        {quizzes === undefined ? (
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
              <Button variant="primary" onClick={() => void handleCreate()}>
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
        )}
      </div>
    </>
  );
}
