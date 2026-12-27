import { fireEvent, render, screen } from '@testing-library/react-native';
import { minTouchTarget } from '@/theme';
import { Checkbox } from './checkbox';

const control = () => screen.getByRole('checkbox', { name: 'Alerts' });

describe('Checkbox', () => {
  it('is one labelled checkbox, as large as a touch target, that reports a press', async () => {
    const onChange = jest.fn();
    await render(<Checkbox label="Alerts" checked={false} onChange={onChange} />);
    expect(control()).toHaveStyle({ minHeight: minTouchTarget });
    await fireEvent.press(control());
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('says whether it is on', async () => {
    await render(<Checkbox label="Alerts" checked={false} onChange={jest.fn()} />);
    expect(control()).not.toBeChecked();
    await screen.rerender(<Checkbox label="Alerts" checked onChange={jest.fn()} />);
    expect(control()).toBeChecked();
  });

  it('ignores presses while disabled', async () => {
    const onChange = jest.fn();
    await render(<Checkbox label="Alerts" checked={false} onChange={onChange} disabled />);
    await fireEvent.press(control());
    expect(onChange).not.toHaveBeenCalled();
    expect(control()).toBeDisabled();
  });
});
