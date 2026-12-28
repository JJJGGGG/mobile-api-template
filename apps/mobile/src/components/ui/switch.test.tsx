import { fireEvent, render, screen } from '@testing-library/react-native';
import { minTouchTarget, space } from '@/theme';
import { Switch } from './switch';

const control = () => screen.getByRole('switch', { name: 'Alerts' });

describe('Switch', () => {
  it('is one labelled switch, as large as a touch target, that reports a press', async () => {
    const onChange = jest.fn();
    await render(<Switch label="Alerts" value={false} onChange={onChange} />);
    expect(control()).toHaveStyle({ minHeight: minTouchTarget });
    await fireEvent.press(control());
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('says whether it is on', async () => {
    await render(<Switch label="Alerts" value={false} onChange={jest.fn()} />);
    expect(control()).not.toBeChecked();
    await screen.rerender(<Switch label="Alerts" value onChange={jest.fn()} />);
    expect(control()).toBeChecked();
  });

  it('ignores presses while disabled', async () => {
    const onChange = jest.fn();
    await render(<Switch label="Alerts" value={false} onChange={onChange} disabled />);
    await fireEvent.press(control());
    expect(onChange).not.toHaveBeenCalled();
    expect(control()).toBeDisabled();
  });

  it('indents its label, with room for the highlight beside it', async () => {
    await render(<Switch label="Alerts" value={false} onChange={jest.fn()} />);
    expect(screen.getByRole('switch')).toHaveStyle({
      paddingStart: space[2] + space[2],
      paddingHorizontal: space[2],
      marginHorizontal: -space[2],
    });
  });
});
