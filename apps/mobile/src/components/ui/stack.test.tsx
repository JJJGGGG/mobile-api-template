import { render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { space } from '@/theme';
import { Stack } from './stack';

const style = () => StyleSheet.flatten((screen.toJSON() as unknown as { props: { style: object } }).props.style);

describe('Stack', () => {
  it('is a column with no spacing by default', async () => {
    await render(
      <Stack>
        <Text>one</Text>
      </Stack>,
    );
    expect(style()).not.toHaveProperty('flexDirection');
    expect(style()).toMatchObject({ gap: undefined, padding: undefined });
  });

  it('lays out a spaced, aligned and wrapping row', async () => {
    await render(
      <Stack direction="horizontal" gap={2} padding={4} align="center" justify="flex-end" wrap>
        <Text>one</Text>
      </Stack>,
    );
    expect(style()).toEqual({
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space[2],
      padding: space[4],
      alignItems: 'center',
      justifyContent: 'flex-end',
    });
  });
});
