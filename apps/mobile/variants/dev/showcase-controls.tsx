import { useState } from 'react';
import { AppText } from '@/components/ui/app-text';
import { Button, type ButtonVariant } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { Dialog } from '@/components/ui/dialog';
import { IconButton } from '@/components/ui/icon-button';
import { Pressable } from '@/components/ui/pressable';
import { Radio } from '@/components/ui/radio';
import { Select } from '@/components/ui/select';
import { Stack } from '@/components/ui/stack';
import { Switch } from '@/components/ui/switch';
import { TextField } from '@/components/ui/text-field';
import { Section } from './showcase-section';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEV__';

const buttonVariants: ButtonVariant[] = ['primary', 'secondary', 'tertiary', 'destructive'];
const options = [
  { value: 'one', label: 'Option one' },
  { value: 'two', label: 'Option two' },
] as const;
type Option = (typeof options)[number]['value'];

const nothing = () => {};

function Buttons() {
  return (
    <Section title="Buttons">
      {buttonVariants.map((variant) => (
        <Button key={variant} variant={variant} label={variant} onPress={nothing} />
      ))}
      <Button label="With icon" icon="check" onPress={nothing} />
      <Button label="Disabled" disabled onPress={nothing} />
      <Button label="Loading" loading onPress={nothing} />
      <IconButton icon="close" accessibilityLabel="Close" onPress={nothing} />
      <Pressable accessibilityRole="button" onPress={nothing}>
        <AppText>Pressable row</AppText>
      </Pressable>
    </Section>
  );
}

function Choices() {
  const [on, setOn] = useState(false);
  const [option, setOption] = useState<Option>('one');
  return (
    <Section title="Choices">
      <Checkbox label="Checkbox" checked={on} onChange={setOn} />
      <Switch label="Switch" value={on} onChange={setOn} />
      {options.map(({ value, label }) => (
        <Radio key={value} label={label} checked={option === value} onPress={() => setOption(value)} />
      ))}
      <Stack direction="horizontal" gap={2}>
        <Chip label="Selectable chip" selected={on} onPress={() => setOn(!on)} />
      </Stack>
      <Select label="Select" options={options} value={option} onChange={setOption} />
    </Section>
  );
}

function Fields() {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Section title="Fields and dialog">
      <TextField label="Text field" value={text} onChangeText={setText} helper="A helper text" />
      <TextField label="With an error" value={text} onChangeText={setText} error="An error message" />
      <Button variant="secondary" label="Open dialog" onPress={() => setOpen(true)} />
      <Dialog
        visible={open}
        title="Dialog title"
        message="A dialog message."
        actions={[{ label: 'Close', onPress: close }]}
        onDismiss={close}
      />
    </Section>
  );
}

export function ShowcaseControls() {
  return (
    <>
      <Buttons />
      <Choices />
      <Fields />
    </>
  );
}
