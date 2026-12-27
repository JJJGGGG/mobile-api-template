import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { space } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { Screen, ScrollScreen } from './screen';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 10, bottom: 20, left: 0, right: 0 }) }));

type Node = { type: string; props: { style: object; contentContainerStyle: object } };
const root = () => screen.toJSON() as unknown as Node;

describe('Screen', () => {
  it('paints the canvas and keeps content inside the safe area', async () => {
    await render(
      <Screen>
        <Text>content</Text>
      </Screen>,
    );
    expect(screen.getByText('content')).toBeTruthy();
    expect(StyleSheet.flatten(root().props.style)).toMatchObject({
      backgroundColor: colorSchemes.light.background.canvas,
      paddingTop: 10 + space[4],
      paddingBottom: 20 + space[4],
    });
  });

});

describe('ScrollScreen', () => {
  it('pads the scroll content', async () => {
    await render(
      <ScrollScreen>
        <Text>content</Text>
      </ScrollScreen>,
    );
    expect(StyleSheet.flatten(root().props.contentContainerStyle)).toMatchObject({ paddingTop: 10 + space[4] });
  });
});
