import { render, screen } from '@testing-library/react-native';
import { blockSize, radius } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { Image } from './image';

// The app's list is empty, so the test gives it one host.
jest.mock('@/config/image-hosts', () => {
  const actual = jest.requireActual('@/config/image-hosts');
  return { isAllowedImageUri: (uri: string) => actual.isAllowedImageUri(uri, ['img.example.com']) };
});

const size = { width: blockSize.lg, height: blockSize.md, borderRadius: radius.md };
const renderImage = (uri: `file://${string}` | `https://${string}`) =>
  render(<Image source={{ uri }} alt="A red door" width="lg" height="md" radius="md" />);
const image = () => screen.getByLabelText('A red door');

describe('Image', () => {
  it.each(['file:///photo.png', 'https://img.example.com/door.png'] as const)(
    'loads %s, read by its alt text and sized from tokens',
    async (uri) => {
      await renderImage(uri);
      expect(image().props.source).toEqual({ uri });
      expect(image()).toHaveStyle(size);
    },
  );

  it('passes on the address alone, never headers, a method or a body', async () => {
    const fromData = { uri: 'https://img.example.com/door.png' as const, method: 'POST', headers: { Host: 'evil.com' } };
    await render(<Image source={fromData} alt="A red door" width="lg" height="md" />);
    expect(image().props.source).toEqual({ uri: fromData.uri });
  });

  it('shows an empty block of the same size for a host that is not listed, and loads nothing', async () => {
    await renderImage('https://tracker.example.net/pixel.png');
    expect(image().props.source).toBeUndefined();
    expect(image()).toHaveStyle({ ...size, backgroundColor: colorSchemes.light.surface.muted });
  });
});
