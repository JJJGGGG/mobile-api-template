import { Checkbox as PaperCheckbox } from 'react-native-paper';
import { ControlRow } from './control-row';

type CheckboxProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Checkbox({ label, checked, onChange, disabled }: CheckboxProps) {
  return (
    <ControlRow role="checkbox" label={label} checked={checked} disabled={disabled} onPress={() => onChange(!checked)}>
      {/* The Android style on both platforms: Paper's iOS one draws nothing while unchecked. */}
      <PaperCheckbox.Android status={checked ? 'checked' : 'unchecked'} disabled={disabled} />
    </ControlRow>
  );
}
