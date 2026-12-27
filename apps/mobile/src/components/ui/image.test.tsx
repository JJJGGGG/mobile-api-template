import { render, screen } from '@testing-library/react-native';
import { blockSize, radius } from '@/theme';
import { Image } from './image';

describe('Image', () => {
  it('is read by its alt text, sized and rounded from tokens', async () => {
    await render(<Image source={{ uri: 'file:///photo.png' }} alt="A red door" width="lg" height="md" radius="md" />);
    expect(screen.getByLabelText('A red door')).toHaveStyle({ width: blockSize.lg, height: blockSize.md, borderRadius: radius.md });
  });
});
