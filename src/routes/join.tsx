import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Header } from '#components/Header';
import { Button } from '#ui/Button/Button';
import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import { useState } from 'react';

export const Route = createFileRoute('/join')({
  component: JoinPage,
});

function JoinPage() {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');

  const onSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = joinCode
      .trim()
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '');

    if (code.length === 0) {
      return;
    }

    void navigate({ to: '/play/$joinCode', params: { joinCode: code } });
  };

  return (
    <>
      <Header
        eyebrow="Join"
        title="Enter a live session"
        description="Paste the host’s code to enter the room. If you were already in the session, your participant entry will reconnect automatically."
      />
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader className="border-b">
          <Heading level="h2">Join by code</Heading>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3" onSubmit={onSubmit}>
            <input
              className="border border-border bg-background px-3 py-2 text-lg tracking-[0.35em] uppercase outline-none focus:border-primary"
              maxLength={6}
              placeholder="ABC123"
              value={joinCode}
              onChange={event => setJoinCode(event.target.value)}
            />
            <Text variant="muted">
              Codes are six characters long and can be shared in person, by
              link, or by QR.
            </Text>
            <Button type="submit" variant="primary">
              Join session
            </Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
