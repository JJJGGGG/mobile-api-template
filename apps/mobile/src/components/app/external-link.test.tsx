import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ExternalLink } from './external-link';

describe('ExternalLink', () => {
  beforeEach(() => jest.clearAllMocks());

  it('is a labelled link that opens the address of its key', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<ExternalLink link="example" label="Terms" />);
    await fireEvent.press(screen.getByRole('link', { name: 'Terms' }));
    expect(openURL).toHaveBeenCalledWith('https://example.com');
  });

  it('swallows a phone that refuses to open it', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('No handler'));
    await render(<ExternalLink link="example" label="Terms" />);
    await fireEvent.press(screen.getByRole('link', { name: 'Terms' }));
    expect(openURL).toHaveBeenCalledTimes(1);
  });
});
