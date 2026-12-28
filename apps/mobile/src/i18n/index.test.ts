import { readIdentity } from '../../scripts/identity';
import { messages } from './index';

const entriesOf = (value: object, prefix = ''): [string, string][] =>
  Object.entries(value).flatMap(([key, child]): [string, string][] =>
    typeof child === 'object' && child !== null ? entriesOf(child, `${prefix}${key}.`) : [[`${prefix}${key}`, child]],
  );
const keysOf = (value: object) => entriesOf(value).map(([key]) => key).sort();

describe('messages', () => {
  it('title Home with the app\'s display name', () => {
    expect(messages.en.home.title).toBe(readIdentity().displayName);
  });

  it.each(Object.entries(messages))('%s has the same keys as English', (_language, dictionary) => {
    expect(keysOf(dictionary)).toEqual(keysOf(messages.en));
  });

  it.each(Object.entries(messages))('%s has no empty text', (_language, dictionary) => {
    expect(entriesOf(dictionary).filter(([, text]) => !text.trim())).toEqual([]);
  });
});
