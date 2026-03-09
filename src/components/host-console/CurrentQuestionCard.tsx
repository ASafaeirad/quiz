import type { SessionQuestionSummary, SessionStatus } from '#models/session';

import { QuestionSummaryCard } from '#components/QuestionSummaryCard';
import { Badge } from '#ui/Badge/Badge';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

interface CurrentQuestionCardProps {
  participantCount: number;
  question: SessionQuestionSummary;
  status: SessionStatus;
}

export function CurrentQuestionCard({
  participantCount,
  question,
  status,
}: CurrentQuestionCardProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex items-center justify-between gap-2">
          <Heading level="h2">
            Q{question.questionIndex + 1}. {question.prompt}
          </Heading>
          <Badge variant="primary">{status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Text variant="muted">
          {question.answeredCount}/{participantCount} participants have
          answered.
        </Text>
        {status === 'question_open' ? (
          question.options.map(option => (
            <div key={option.id} className="border border-border p-3">
              <Text>{option.label}</Text>
            </div>
          ))
        ) : (
          <QuestionSummaryCard question={question} />
        )}
      </CardContent>
    </Card>
  );
}
