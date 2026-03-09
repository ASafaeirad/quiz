import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

export function LobbyCard() {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h2">Lobby</Heading>
      </CardHeader>
      <CardContent>
        <Text variant="muted">
          Participants can join now. The first question stays hidden until you
          open it.
        </Text>
      </CardContent>
    </Card>
  );
}
