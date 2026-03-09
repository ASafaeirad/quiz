import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

export function AppShell({
  actions,
  children,
  description,
  eyebrow,
  title,
}: React.PropsWithChildren<{
  actions?: React.ReactNode;
  description?: string;
  eyebrow?: string;
  title: string;
}>) {
  return (
    <div className="noise min-h-screen bg-background px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-3 border border-border bg-card p-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            {eyebrow ? (
              <Text size="sm" weight="medium" variant="primary">
                {eyebrow}
              </Text>
            ) : null}
            <Heading level="h1">{title}</Heading>
            {description ? <Text variant="muted">{description}</Text> : null}
          </div>
          {actions ? (
            <div className="flex flex-wrap gap-2">{actions}</div>
          ) : null}
        </header>
        {children}
      </div>
    </div>
  );
}
