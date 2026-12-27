import { Linking } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Pressable } from '@/components/ui/pressable';
import { Stack } from '@/components/ui/stack';

// Every address the app may open outside itself. Adapt per app: a screen picks a key, and no
// address ever comes from data or from a user.
const LINKS = {
  example: 'https://example.com',
} as const;

type ExternalLinkProps = {
  link: keyof typeof LINKS;
  label: string;
};

// The addresses are fixed web addresses, which every phone can open, so there is nothing to tell
// the user in the rare refusal; the catch keeps it from becoming an unhandled rejection.
const open = (url: string) => Linking.openURL(url).catch(() => undefined);

export function ExternalLink({ link, label }: ExternalLinkProps) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={() => void open(LINKS[link])}>
      <Stack direction="horizontal" gap={1} align="center">
        <AppText tone="accent">{label}</AppText>
        <Icon name="externalLink" size="sm" tone="accent" />
      </Stack>
    </Pressable>
  );
}
