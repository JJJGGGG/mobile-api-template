import { Image as NativeImage, View } from 'react-native';
import { isAllowedImageUri } from '@/config/image-hosts';
import { blockSize, radius as radii, useTokens } from '@/theme';

/** A bundled or on-device file, or an https address on a host listed in config/image-hosts.ts. */
type ImageSource = number | { uri: `file://${string}` | `content://${string}` | `https://${string}` };

type ImageProps = {
  source: ImageSource;
  /** What the image shows, read by screen readers. */
  alt: string;
  width: keyof typeof blockSize;
  height: keyof typeof blockSize;
  radius?: keyof typeof radii;
};

export function Image({ source, alt, width, height, radius }: ImageProps) {
  const { color } = useTokens();
  const box = { width: blockSize[width], height: blockSize[height], borderRadius: radius && radii[radius] };

  // An address from data is checked here, whatever its type says.
  if (typeof source !== 'number' && !isAllowedImageUri(source.uri)) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={alt}
        style={[box, { backgroundColor: color.surface.muted }]}
      />
    );
  }
  // Only what was checked goes on: a wider object could also carry headers, a method or a body.
  const checked = typeof source === 'number' ? source : { uri: source.uri };
  return <NativeImage source={checked} alt={alt} style={box} />;
}
