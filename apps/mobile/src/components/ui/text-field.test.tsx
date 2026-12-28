import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import { space } from '@/theme';
import { TextField } from './text-field';

const userText = 'https://example.com a@example.com +1 555 0100';

describe('TextField', () => {
  it('is a labelled input that reports what is typed', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Title" value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Title'), 'Lunch');
    expect(onChangeText).toHaveBeenCalledWith('Lunch');
  });

  it('shows the helper, replaced by the error', async () => {
    await render(<TextField label="Title" value="" onChangeText={jest.fn()} helper="Short" />);
    expect(screen.getByText('Short')).toBeTruthy();
    await screen.rerender(<TextField label="Title" value="" onChangeText={jest.fn()} helper="Short" error="Required" />);
    expect(screen.getByText('Required')).toBeTruthy();
    expect(screen.queryByText('Short')).toBeNull();
  });

  it('indents its message by the same step as the control labels', async () => {
    await render(<TextField label="Title" value="" onChangeText={jest.fn()} helper="Short" />);
    expect(screen.getByText('Short')).toHaveStyle({ paddingHorizontal: space[2] });
  });

  it('gives the helper or the error as the hint of the input', async () => {
    await render(<TextField label="Title" value="" onChangeText={jest.fn()} helper="Short" />);
    expect(screen.getByLabelText('Title').props.accessibilityHint).toBe('Short');
    await screen.rerender(<TextField label="Title" value="" onChangeText={jest.fn()} error="Required" />);
    expect(screen.getByLabelText('Title').props.accessibilityHint).toBe('Required');
  });

  // Android may not announce a live region that appears together with its text.
  it('keeps the live region of its message mounted', async () => {
    const region = '"accessibilityLiveRegion":"polite"';
    await render(<TextField label="Title" value="" onChangeText={jest.fn()} />);
    expect(JSON.stringify(screen.toJSON())).toContain(region);
    await screen.rerender(<TextField label="Title" value="" onChangeText={jest.fn()} error="Required" />);
    expect(JSON.stringify(screen.toJSON())).toContain(region);
  });

  it('announces the error, not the helper', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockClear();
    await render(<TextField label="Title" value="" onChangeText={jest.fn()} helper="Short" />);
    expect(announce).not.toHaveBeenCalled();
    await screen.rerender(<TextField label="Title" value="" onChangeText={jest.fn()} error="Required" />);
    expect(announce).toHaveBeenCalledWith('Required');
  });

  it('lets the input text scale freely', async () => {
    await render(<TextField label="Title" value="Lunch" onChangeText={jest.fn()} />);
    expect(screen.getByDisplayValue('Lunch').props.maxFontSizeMultiplier).toBe(0);
  });

  it.each([false, true])('never turns user text into links (multiline: %s)', async (multiline) => {
    const openURL = jest.spyOn(Linking, 'openURL');
    await render(<TextField label="Notes" value={userText} onChangeText={jest.fn()} multiline={multiline} />);
    const input = screen.getByDisplayValue(userText);
    expect(input.props.dataDetectorTypes).toBe('none');
    await fireEvent.press(input);
    expect(screen.queryByRole('link')).toBeNull();
    expect(openURL).not.toHaveBeenCalled();
  });
});
