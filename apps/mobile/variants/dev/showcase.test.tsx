import { act, render, screen } from '@testing-library/react-native';
import fs from 'node:fs';
import path from 'node:path';
import { PaperProvider } from 'react-native-paper';
import { colorSchemes } from '@/theme/colors';
import { type } from '@/theme';
import { Showcase } from './showcase';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Files of components/ui that draw nothing by themselves: parts of other primitives and hooks.
const INTERNAL = ['control-row', 'field', 'portal-host', 'press-area', 'tone', 'use-announcement', 'use-reduce-motion'];

const uiFiles = fs
  .readdirSync(path.join(__dirname, '../../src/components/ui'))
  .filter((file) => !file.includes('.test.'))
  .map((file) => file.replace(/\.tsx?$/, ''));

const showcaseSource = fs
  .readdirSync(__dirname)
  .filter((file) => file.startsWith('showcase') && !file.includes('.test.'))
  .map((file) => fs.readFileSync(path.join(__dirname, file), 'utf8'))
  .join('\n');

// The closed menu of the Select runs its closing animation after mounting: finish it inside act.
async function renderShowcase() {
  await render(<Showcase />, { wrapper: PaperProvider });
  await act(() => jest.advanceTimersByTimeAsync(500));
}

describe('the dev Showcase', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it.each(uiFiles.filter((name) => !INTERNAL.includes(name)))('draws the %s primitive', (name) => {
    expect(showcaseSource).toContain(`'@/components/ui/${name}'`);
  });

  it('shows every type role, also strong and numeric', async () => {
    await renderShowcase();
    for (const role of Object.keys(type)) {
      expect(screen.getAllByText(role).length).toBeGreaterThan(0);
      expect(screen.getByText(`${role} strong`)).toBeTruthy();
      expect(screen.getByText(`${role} numeric 1234567890`)).toBeTruthy();
    }
  });

  it('shows every color role with its name and swatch', async () => {
    const roles = (group: object, prefix = ''): [string, string][] =>
      Object.entries(group).flatMap(([key, value]: [string, string | object]) =>
        typeof value === 'string' ? [[`${prefix}${key}`, value]] : roles(value, `${prefix}${key}.`),
      );
    const expected = roles(colorSchemes.light);
    await renderShowcase();
    for (const [name, value] of expected) {
      expect(screen.getByText(name)).toBeTruthy();
      expect(screen.getByTestId(`swatch-${name}`)).toHaveStyle({ backgroundColor: value });
    }
    expect(screen.getAllByTestId(/^swatch-/)).toHaveLength(expected.length);
  });
});
