import { RadioButton } from 'react-native-paper';
import { ControlRow } from './control-row';

type RadioProps = {
  label: string;
  checked: boolean;
  /** Chooses this option. The caller unchecks the others. */
  onPress: () => void;
  disabled?: boolean;
};

export function Radio({ label, checked, onPress, disabled }: RadioProps) {
  return (
    <ControlRow role="radio" label={label} checked={checked} disabled={disabled} onPress={onPress}>
      {/* The Android style on both platforms: Paper's iOS one draws nothing while unchecked. */}
      <RadioButton.Android value={label} status={checked ? 'checked' : 'unchecked'} disabled={disabled} />
    </ControlRow>
  );
}
