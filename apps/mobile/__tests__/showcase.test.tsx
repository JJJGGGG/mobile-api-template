import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import ShowcaseScreen from '@/app/showcase';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

describe('the showcase route without a build variant', () => {
  it('goes Home', async () => {
    await renderRouter({ index: () => <Text>home</Text>, showcase: ShowcaseScreen }, { initialUrl: '/showcase' });
    expect(screen.getByText('home')).toBeTruthy();
    expect(screen).toHavePathname('/');
  });
});
