import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Stack } from '@/components/ui/stack';
import { borderWidth, radius, space, type, type TypeRole, useTokens } from '@/theme';
import { Section } from './showcase-section';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEV__';

const typeRoles = Object.keys(type).filter((role): role is TypeRole => role in type);

/** Every color role by its name, such as `status.danger.text`, with its value. */
function colorRoles(group: object, prefix = ''): [name: string, value: string][] {
  return Object.entries(group).flatMap(([key, value]: [string, string | object]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value]] : colorRoles(value, `${prefix}${key}.`),
  );
}

function Swatch({ name, value }: { name: string; value: string }) {
  const { color } = useTokens();
  return (
    <Stack direction="horizontal" gap={3} align="center">
      <View testID={`swatch-${name}`} style={[styles.swatch, { backgroundColor: value, borderColor: color.border.strong }]} />
      <AppText>{name}</AppText>
    </Stack>
  );
}

export function ShowcaseTheme() {
  const { color } = useTokens();
  return (
    <>
      <Section title="Type roles">
        {typeRoles.map((role) => (
          <Stack key={role} gap={1}>
            <AppText variant={role}>{role}</AppText>
            <AppText variant={role} strong>{`${role} strong`}</AppText>
            <AppText variant={role} numeric>{`${role} numeric 1234567890`}</AppText>
          </Stack>
        ))}
      </Section>
      <Section title="Color roles">
        {colorRoles(color).map(([name, value]) => (
          <Swatch key={name} name={name} value={value} />
        ))}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  swatch: { width: space[8], height: space[8], borderRadius: radius.sm, borderWidth: borderWidth.thin },
});
