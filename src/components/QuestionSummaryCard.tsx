import type { SessionQuestionSummary } from '#models/session';

import { Badge } from '#ui/Badge/Badge';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

export function QuestionSummaryCard({
  question,
}: {
  question: SessionQuestionSummary;
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <Heading level="h3">
              Q{question.questionIndex + 1}. {question.prompt}
            </Heading>
            <Text variant="muted">
              {question.answeredCount} answers • {question.points} point
              {question.points === 1 ? '' : 's'}
            </Text>
          </div>
          <Badge variant="primary">{question.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {question.options.map(option => {
          const isSelected = option.id === question.selectedOptionId;

          return (
            <div
              key={option.id}
              className="flex items-center justify-between border border-border p-3"
            >
              <div className="flex items-center gap-2">
                {option.isCorrect ? (
                  <Badge variant="primary">Correct</Badge>
                ) : null}
                {isSelected ? <Badge>You</Badge> : null}
                <Text>{option.label}</Text>
              </div>
              <Text weight="medium">
                {option.count == null
                  ? 'Hidden'
                  : `${option.count} vote${option.count === 1 ? '' : 's'}`}
              </Text>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
