import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Menu, TextInput, TouchableRipple } from 'react-native-paper';
import { useT } from '@/i18n';
import { minTouchTarget, space } from '@/theme';
import { AppText } from './app-text';
import { Field, FieldInput } from './field';
import { Icon } from './icon';
import { Pressable } from './pressable';

export type SelectOption<Value extends string> = { value: Value; label: string };

type SelectProps<Value extends string> = {
  label: string;
  options: readonly SelectOption<Value>[];
  /** Undefined while nothing is chosen. */
  value: Value | undefined;
  onChange: (value: Value) => void;
  helper?: string;
  error?: string;
  disabled?: boolean;
};

type AnchorProps = {
  label: string;
  chosen: string;
  hint?: string;
  invalid: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** What opens the menu: it looks like a TextField and reads as one button. */
function Anchor({ label, chosen, hint, invalid, disabled, onPress }: AnchorProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={chosen ? `${label}, ${chosen}` : label}
      accessibilityHint={hint}
      disabled={disabled}
      onPress={onPress}
      style={styles.anchor}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <FieldInput
          label={label}
          value={chosen}
          editable={false}
          disabled={disabled}
          error={invalid}
          right={<TextInput.Icon icon={() => <Icon name="expand" size="lg" tone={disabled ? 'tertiary' : 'secondary'} />} />}
        />
      </View>
    </Pressable>
  );
}

type OptionRowProps = { label: string; selected: boolean; onPress: () => void };

// Not Paper's Menu.Item, which cuts a long label to one line.
function OptionRow({ label, selected, onPress }: OptionRowProps) {
  return (
    <TouchableRipple
      accessible
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.target}>
      <View style={styles.row}>
        <AppText style={styles.label}>{label}</AppText>
        {/* A check, so the chosen option doesn't depend on color alone. */}
        {selected && <Icon name="check" />}
      </View>
    </TouchableRipple>
  );
}

export function Select<Value extends string>({ label, options, value, onChange, helper, error, disabled }: SelectProps<Value>) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [fieldWidth, setFieldWidth] = useState<number>();
  // An open menu closes when the field is disabled, and stays closed once it is enabled again.
  if (open && disabled) setOpen(false);
  const chosen = options.find((option) => option.value === value)?.label ?? '';
  const choose = (next: Value) => {
    setOpen(false);
    onChange(next);
  };

  return (
    <Field helper={helper} error={error}>
      <Menu
        visible={open}
        onDismiss={() => setOpen(false)}
        anchorPosition="bottom"
        overlayAccessibilityLabel={t.ui.closeMenu}
        anchor={
          <View onLayout={(event) => setFieldWidth(event.nativeEvent.layout.width)}>
            <Anchor
              label={label}
              chosen={chosen}
              hint={error ?? helper}
              invalid={Boolean(error)}
              disabled={disabled}
              onPress={() => setOpen(true)}
            />
          </View>
        }>
        {/* As wide as the field: Paper's menu has no limit, so a long label pushes it off the screen. */}
        <View testID="select-options" style={{ width: fieldWidth }}>
          {options.map((option) => (
            <OptionRow
              key={option.value}
              label={option.label}
              selected={option.value === value}
              onPress={() => choose(option.value)}
            />
          ))}
        </View>
      </Menu>
    </Field>
  );
}

const styles = StyleSheet.create({
  // The field draws its own box, so it lines up with the other fields.
  // Square, so the press area doesn't clip the corners of the field's outline.
  anchor: { marginHorizontal: 0, paddingHorizontal: 0, borderRadius: 0 },
  target: { minHeight: minTouchTarget, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], paddingVertical: space[2] },
  label: { flexShrink: 1 },
});
