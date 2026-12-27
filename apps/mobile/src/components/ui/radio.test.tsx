import { fireEvent, render, screen } from '@testing-library/react-native';
import { minTouchTarget } from '@/theme';
import { Radio } from './radio';

const control = () => screen.getByRole('radio', { name: 'Alerts' });

describe('Radio', () => {
  it('is one labelled radio, as large as a touch target, that reports a press', async () => {
    const onPress = jest.fn();
    await render(<Radio label="Alerts" checked={false} onPress={onPress} />);
    expect(control()).toHaveStyle({ minHeight: minTouchTarget });
    await fireEvent.press(control());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('says whether it is on', async () => {
    await render(<Radio label="Alerts" checked={false} onPress={jest.fn()} />);
    expect(control()).not.toBeChecked();
    await screen.rerender(<Radio label="Alerts" checked onPress={jest.fn()} />);
    expect(control()).toBeChecked();
  });

  it('ignores presses while disabled', async () => {
    const onPress = jest.fn();
    await render(<Radio label="Alerts" checked={false} onPress={onPress} disabled />);
    await fireEvent.press(control());
    expect(onPress).not.toHaveBeenCalled();
    expect(control()).toBeDisabled();
  });
});
