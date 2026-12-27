import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { getAnimatedStyle } from 'react-native-reanimated';
import { blockSize, pulse, radius } from '@/theme';
import { Skeleton } from './skeleton';

require('react-native-reanimated').setUpTests();

const block = () => screen.getByTestId('skeleton', { includeHiddenElements: true });
// The package's types declare the native version of this helper only for its web build.
const animatedStyle = getAnimatedStyle as unknown as (component: unknown) => { opacity: number };
const opacity = () => animatedStyle(block()).opacity;
const halfPulse = () => act(() => jest.advanceTimersByTime(pulse.halfMs));

describe('Skeleton', () => {
  let changeSetting: (reduceMotion: boolean) => void;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_event, handler) => {
      changeSetting = handler as unknown as typeof changeSetting;
      return { remove: jest.fn() } as never;
    });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const reduceMotion = (on: boolean) => jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(on);

  it('takes its size and radius from the tokens', async () => {
    reduceMotion(true);
    await render(<Skeleton width="full" height="md" radius="lg" />);
    expect(block()).toHaveStyle({ width: blockSize.full, height: blockSize.md, borderRadius: radius.lg });
  });

  it('pulses', async () => {
    reduceMotion(false);
    await render(<Skeleton width="lg" height="sm" />);
    await halfPulse();
    expect(opacity()).toBe(pulse.faded);
  });

  it('stays still with reduce motion on, also when it is turned on later', async () => {
    reduceMotion(true);
    await render(<Skeleton width="lg" height="sm" />);
    await halfPulse();
    expect(opacity()).toBe(pulse.opaque);
    await act(() => changeSetting(false));
    await halfPulse();
    expect(opacity()).toBe(pulse.faded);
    await act(() => changeSetting(true));
    await halfPulse();
    expect(opacity()).toBe(pulse.opaque);
  });
});
