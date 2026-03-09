import { Badge } from '#ui/Badge/Badge';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

interface JoinDetailsCardProps {
  joinCode: string;
  joinUrl: string;
}

export function JoinDetailsCard({ joinCode, joinUrl }: JoinDetailsCardProps) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Join details</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="primary">{joinCode}</Badge>
          <Text variant="muted">{joinUrl}</Text>
        </div>
      </CardContent>
    </Card>
  );
}
