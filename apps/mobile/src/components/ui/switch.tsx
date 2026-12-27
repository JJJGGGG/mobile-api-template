import { Switch as PaperSwitch } from 'react-native-paper';
import { ControlRow } from './control-row';

type SwitchProps = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

export function Switch({ label, value, onChange, disabled }: SwitchProps) {
  return (
    <ControlRow role="switch" label={label} checked={value} disabled={disabled} onPress={() => onChange(!value)}>
      <PaperSwitch value={value} disabled={disabled} />
    </ControlRow>
  );
}
