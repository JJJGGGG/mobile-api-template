import { renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { useAnnouncement } from './use-announcement';

describe('useAnnouncement', () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  let platform: { restore: () => void } | undefined;
  beforeEach(() => announce.mockClear());
  afterEach(() => platform?.restore());

  it('announces a message and each change of it', async () => {
    const { rerender } = await renderHook((message: string) => useAnnouncement(message), { initialProps: 'one' });
    await rerender('two');
    expect(announce.mock.calls).toEqual([['one'], ['two']]);
  });

  it('leaves Android to its live regions', async () => {
    platform = jest.replaceProperty(Platform, 'OS', 'android');
    await renderHook(() => useAnnouncement('one'));
    expect(announce).not.toHaveBeenCalled();
  });

  it('stays quiet without a message', async () => {
    await renderHook(() => useAnnouncement(undefined));
    expect(announce).not.toHaveBeenCalled();
  });
});
