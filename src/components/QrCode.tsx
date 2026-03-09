import { Card, CardContent, CardHeader } from '#ui/Card/Card';
import { Heading } from '#ui/Heading/Heading';
import { Text } from '#ui/Text/Text';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function QrCode({
  label = 'Join QR',
  value,
}: {
  label?: string;
  value: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void QRCode.toDataURL(value, {
      margin: 1,
      width: 256,
      color: {
        dark: '#f7f7f7',
        light: '#00000000',
      },
    }).then(result => {
      if (!cancelled) {
        setSrc(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [value]);

  return (
    <Card>
      <CardHeader className="border-b">
        <Heading level="h3">{label}</Heading>
      </CardHeader>
      <CardContent className="flex items-center justify-center">
        {src ? (
          <img
            src={src}
            alt={label}
            className="size-48 border border-border p-2"
          />
        ) : (
          <Text variant="muted">Rendering QR code…</Text>
        )}
      </CardContent>
    </Card>
  );
}
