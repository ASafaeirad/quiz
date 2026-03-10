import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Header } from '#components/Header';
import { LiveSessionCard } from '#components/quiz-editor/LiveSessionCard';
import { QuestionListSection } from '#components/quiz-editor/QuestionListSection';
import { QuizTitleCard } from '#components/quiz-editor/QuizTitleCard';
import { ValidationCard } from '#components/quiz-editor/ValidationCard';
import { api } from '#convex/api';
import { Button } from '#ui/Button/Button';
import { Card, CardContent } from '#ui/Card/Card';
import { Text } from '#ui/Text/Text';
import { useMutation, useQuery } from 'convex/react';
import { useCallback, useState } from 'react';

import type { Id } from '../../../../convex/_generated/dataModel';

export const Route = createFileRoute('/_authenticated/quizzes/$quizId')({
  component: QuizEditorPage,
});

function QuizEditorPage() {
  const navigate = useNavigate();
  const { quizId: rawQuizId } = Route.useParams();
  const quizId = rawQuizId as Id<'quizzes'>;
  const data = useQuery(api.quizzes.getEditor, { quizId });
  const updateMeta = useMutation(api.quizzes.updateMeta);
  const createSession = useMutation(api.sessions.createLobby);
  const reorderQuestions = useMutation(api.quizzes.reorderQuestions);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [revealMode, setRevealMode] = useState<'final_only' | 'per_question'>(
    'per_question',
  );
  const title = data ? (titleDraft ?? data.quiz.title) : '';

  const handleSaveTitle = useCallback(async () => {
    if (!data) {
      return;
    }

    try {
      setTitleError(null);
      await updateMeta({ quizId, title });
      setTitleDraft(null);
    } catch (error) {
      setTitleError(
        error instanceof Error ? error.message : 'Unable to save title.',
      );
    }
  }, [data, quizId, title, updateMeta]);

  const handleCreateSession = useCallback(async () => {
    try {
      setSessionError(null);
      const sessionId = await createSession({ quizId, revealMode });
      await navigate({
        to: '/sessions/$sessionId/host',
        params: { sessionId: sessionId as string },
      });
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : 'Unable to create session.',
      );
    }
  }, [createSession, navigate, quizId, revealMode]);

  const moveQuestion = useCallback(
    async (questionId: string, direction: -1 | 1) => {
      if (!data) {
        return;
      }

      const index = data.questions.findIndex(
        question => question._id === questionId,
      );
      const targetIndex = index + direction;

      if (
        index < 0 ||
        targetIndex < 0 ||
        targetIndex >= data.questions.length
      ) {
        return;
      }

      const nextOrder = [...data.questions.map(question => question._id)];
      const [moved] = nextOrder.splice(index, 1);
      nextOrder.splice(targetIndex, 0, moved);
      await reorderQuestions({ quizId, questionIds: nextOrder });
    },
    [data, quizId, reorderQuestions],
  );

  if (data === undefined) {
    return (
      <Header title="Loading quiz…">
        <Card>
          <CardContent>
            <Text variant="muted">Fetching quiz editor…</Text>
          </CardContent>
        </Card>
      </Header>
    );
  }

  return (
    <>
      <Header
        eyebrow="Quiz editor"
        title={data.quiz.title}
        description="Single-choice multiple-choice only. Structure changes are locked while a live session is active."
        actions={
          <Link to="/quizzes">
            <Button>Back to dashboard</Button>
          </Link>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="grid gap-4">
          <QuizTitleCard
            title={title}
            titleError={titleError}
            onSaveTitle={() => void handleSaveTitle()}
            onTitleChange={setTitleDraft}
          />

          <QuestionListSection
            hasActiveSession={Boolean(data.activeSession)}
            questions={data.questions}
            quizId={quizId}
            onMoveQuestion={(questionId, direction) =>
              void moveQuestion(questionId, direction)
            }
          />
        </div>

        <div className="grid gap-4">
          <LiveSessionCard
            activeSession={data.activeSession}
            canCreate={data.validationErrors.length === 0}
            revealMode={revealMode}
            sessionError={sessionError}
            onCreateSession={() => void handleCreateSession()}
            onRevealModeChange={setRevealMode}
          />

          <ValidationCard validationErrors={data.validationErrors} />
        </div>
      </div>
    </>
  );
}
