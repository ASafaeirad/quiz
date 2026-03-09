import type { SessionQuestionSummary } from '#models/session';

import { QuestionSummaryCard } from '#components/QuestionSummaryCard';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

interface CompletedSummarySectionProps {
  questions: SessionQuestionSummary[];
}

export function CompletedSummarySection({
  questions,
}: CompletedSummarySectionProps) {
  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader className="border-b">
          <Heading level="h2">Final question summaries</Heading>
        </CardHeader>
        <CardContent>
          <Text variant="muted">
            Every question now shows the correct answer and vote totals.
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
