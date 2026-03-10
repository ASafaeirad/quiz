import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';

export function Header({
  actions,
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
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
