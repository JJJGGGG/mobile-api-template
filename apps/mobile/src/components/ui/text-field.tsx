import type { TextInputProps } from 'react-native-paper';
import { Field, FieldInput } from './field';

// An explicit list, not all of TextInputProps: no caller can turn data detection on.
type TextFieldProps = Pick<
  TextInputProps,
  'placeholder' | 'multiline' | 'maxLength' | 'keyboardType' | 'autoCapitalize' | 'secureTextEntry' | 'disabled'
> & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  helper?: string;
  error?: string;
};

export function TextField({ label, helper, error, ...input }: TextFieldProps) {
  return (
    <Field helper={helper} error={error}>
      <FieldInput {...input} label={label} accessibilityLabel={label} accessibilityHint={error ?? helper} error={Boolean(error)} />
    </Field>
  );
}
