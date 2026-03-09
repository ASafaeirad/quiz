import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

interface ValidationCardProps {
  validationErrors: string[];
}

export function ValidationCard({ validationErrors }: ValidationCardProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Validation</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {validationErrors.length === 0 ? (
          <Text variant="primary">Quiz is ready to host.</Text>
        ) : (
          validationErrors.map(error => (
            <Text key={error} size="sm" variant="muted">
              {error}
            </Text>
          ))
        )}
      </CardContent>
    </Card>
  );
}
