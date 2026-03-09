import type { LeaderboardRow } from '#models/session';

import { Avatar } from '#ui/Avatar/Avatar';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

export function Leaderboard({
  rows,
  title = 'Leaderboard',
}: {
  rows: LeaderboardRow[];
  title?: string;
}) {
  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h3">{title}</Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 ? (
          <Text variant="muted">No scores yet.</Text>
        ) : (
          rows.map((row, index) => (
            <div
              key={row.participantId}
              className="flex items-center justify-between border border-border p-3"
            >
              <div className="flex items-center gap-3">
                <Text weight="bold">{String(index + 1).padStart(2, '0')}</Text>
                <Avatar
                  src={row.avatarUrl ?? undefined}
                  fallback={row.displayName.slice(0, 1).toUpperCase()}
                />
                <div className="flex flex-col">
                  <Text weight="medium">{row.displayName}</Text>
                  {row.isCurrentParticipant ? (
                    <Text size="sm" variant="primary">
                      You
                    </Text>
                  ) : null}
                </div>
              </div>
              <Text size="lg" weight="bold">
                {row.score}
              </Text>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
