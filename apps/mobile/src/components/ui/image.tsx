import { Image as NativeImage } from 'react-native';
import { blockSize, radius as radii } from '@/theme';

/** A bundled or on-device file. No remote URL: only src/api/client.ts reaches the network. */
type ImageSource = number | { uri: `file://${string}` | `content://${string}` };

type ImageProps = {
  source: ImageSource;
  /** What the image shows, read by screen readers. */
  alt: string;
  width: keyof typeof blockSize;
  height: keyof typeof blockSize;
  radius?: keyof typeof radii;
};

export function Image({ source, alt, width, height, radius }: ImageProps) {
  return (
    <NativeImage
      source={source}
      alt={alt}
      style={{ width: blockSize[width], height: blockSize[height], borderRadius: radius && radii[radius] }}
    />
  );
}
