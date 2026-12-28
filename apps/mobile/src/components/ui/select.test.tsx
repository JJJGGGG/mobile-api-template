import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import { Select } from './select';

const options = [
  { value: 'cl', label: 'Chile' },
  { value: 'pe', label: 'Peru' },
] as const;

type Value = (typeof options)[number]['value'];

// The menu is drawn through Paper's portal.
const field = (value: Value | undefined, onChange = jest.fn(), error?: string, disabled?: boolean) => (
  <PaperProvider>
    <Select label="Country" options={options} value={value} onChange={onChange} error={error} disabled={disabled} />
  </PaperProvider>
);

// A closed menu still runs its closing animation after mounting, which would close one opened at once.
// Fake timers run the animations at once, inside act.
const settle = () => act(() => jest.advanceTimersByTimeAsync(500));

// The test renderer never applies the menu's fade-in, so its items still count as hidden.
const item = (name: string) => screen.getByRole('menuitem', { name, includeHiddenElements: true });

describe('Select', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  // Paper's menu opens only once it has measured a size, which the test renderer never reports.
  beforeAll(() => {
    const native = require('@react-native/jest-preset/jest/MockNativeMethods').default;
    native.measureInWindow.mockImplementation((report: (x: number, y: number, width: number, height: number) => void) =>
      report(0, 0, 200, 48),
    );
  });

  it('is one button that says its label and what is chosen', async () => {
    await render(field(undefined));
    expect(screen.getByRole('button', { name: 'Country' })).toBeTruthy();
    await screen.rerender(field('pe'));
    expect(screen.getByRole('button', { name: 'Country, Peru' })).toBeTruthy();
  });

  it('opens the options, marking the chosen one, and reports the choice', async () => {
    const onChange = jest.fn();
    await render(field('cl', onChange));
    expect(screen.queryByText('Peru')).toBeNull();
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: 'Country, Chile' }));
    await settle();
    expect(item('Chile')).toBeSelected();
    expect(item('Peru')).not.toBeSelected();
    await fireEvent.press(item('Peru'));
    expect(onChange).toHaveBeenCalledWith('pe');
  });

  it.each([
    ['choosing an option', () => item('Peru'), 1],
    ['dismissing it', () => screen.getByRole('button', { name: 'Close menu', includeHiddenElements: true }), 0],
  ])('closes the menu after %s', async (_way, target, choices) => {
    const onChange = jest.fn();
    await render(field('cl', onChange));
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: 'Country, Chile' }));
    await settle();
    await fireEvent.press(target());
    await settle();
    expect(screen.queryByText('Peru', { includeHiddenElements: true })).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(choices);
  });

  it('keeps its field aligned with the other fields', async () => {
    await render(field('cl'));
    expect(screen.getByRole('button', { name: 'Country, Chile' })).toHaveStyle({ marginHorizontal: 0, paddingHorizontal: 0, borderRadius: 0 });
  });

  it('draws the options as wide as the field, so a long label wraps', async () => {
    await render(field('cl'));
    await settle();
    const anchor = screen.getByRole('button', { name: 'Country, Chile' });
    // The View around the button is what measures the field.
    await fireEvent(anchor.parent!, 'layout', { nativeEvent: { layout: { width: 320 } } });
    await fireEvent.press(anchor);
    await settle();
    expect(screen.getByTestId('select-options', { includeHiddenElements: true })).toHaveStyle({ width: 320 });
  });

  it('does not open while disabled', async () => {
    await render(field('cl', jest.fn(), undefined, true));
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: 'Country, Chile' }));
    await settle();
    expect(screen.queryByText('Peru', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole('button', { name: 'Country, Chile' })).toBeDisabled();
  });

  it('closes an open menu when it is disabled, also after it is enabled again', async () => {
    const hidden = { includeHiddenElements: true };
    await render(field('cl'));
    await settle();
    await fireEvent.press(screen.getByRole('button', { name: 'Country, Chile' }));
    await settle();
    await screen.rerender(field('cl', jest.fn(), undefined, true));
    await settle();
    expect(screen.queryByText('Peru', hidden)).toBeNull();
    await screen.rerender(field('cl'));
    await settle();
    expect(screen.queryByText('Peru', hidden)).toBeNull();
  });

  it('shows its error, also as the hint of the button', async () => {
    await render(field(undefined, jest.fn(), 'Required'));
    expect(screen.getByText('Required')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Country' }).props.accessibilityHint).toBe('Required');
  });
});
