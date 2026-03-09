import { Text } from '#ui/Text/Text';

interface StatusRowProps {
  label: string;
  value: string;
}

export function StatusRow({ label, value }: StatusRowProps) {
  return (
    <div className="flex items-center justify-between border border-border p-3">
      <Text variant="muted">{label}</Text>
      <Text weight="medium">{value}</Text>
    </div>
  );
}
