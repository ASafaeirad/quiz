import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

interface QuizTitleCardProps {
  title: string;
  titleError: string | null;
  onSaveTitle: () => void;
  onTitleChange: (value: string) => void;
}

export function QuizTitleCard({
  title,
  titleError,
  onSaveTitle,
  onTitleChange,
}: QuizTitleCardProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Quiz title</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          className="flex-1 border border-border bg-background px-3 py-2 outline-none focus:border-primary"
          value={title}
          onBlur={onSaveTitle}
          onChange={event => onTitleChange(event.target.value)}
        />
        <Button variant="primary" onClick={onSaveTitle}>
          Save title
        </Button>
        {titleError ? <Text variant="destructive">{titleError}</Text> : null}
      </CardContent>
    </Card>
  );
}
