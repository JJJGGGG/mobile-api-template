import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultsFrom, deriveIdentity, problemWith, slugOf } from './identity.mjs';

test('makes a slug from the name', () => {
  assert.equal(slugOf('TodoApp'), 'todoapp');
  assert.equal(slugOf("  Joe's Café 2 "), 'joe-s-cafe-2');
  assert.equal(slugOf('日本'), '');
});

test('derives the scheme and app id without hyphens', () => {
  assert.deepEqual(deriveIdentity('Sample App', 'org.sample'), {
    displayName: 'Sample App',
    slug: 'sample-app',
    scheme: 'sampleapp',
    appId: 'org.sample.sampleapp',
  });
});

test('accepts valid values', () => {
  const valid = { name: "Joe's App", domain: 'com.example', slug: 'a-b2', scheme: 'my.app+x', appId: 'com.example.app2' };
  for (const [field, value] of Object.entries(valid)) assert.equal(problemWith[field](value), undefined, field);
});

test('rejects what a store, Android, iOS or a link would not take', () => {
  const invalid = {
    name: ['', '   ', 'two\nlines'],
    domain: ['com', 'Com.example', 'com.my-org', 'com.1x', 'com..x'],
    slug: ['', 'A', 'a_b', '-a', 'a-'],
    scheme: ['', '1app', 'My', 'a b', 'http', 'https', 'exp'],
    appId: ['com.example', 'com.example.my-app', 'com.example.my_app', 'com.example.2app', 'com.example.new'],
  };
  for (const [field, values] of Object.entries(invalid)) {
    for (const value of values) assert.equal(typeof problemWith[field](value), 'string', `${field}: ${value}`);
  }
});

test('offers the name and domain that app-identity.json holds', () => {
  const identity = { displayName: 'Todo', appId: 'org.todo.app' };
  assert.deepEqual(defaultsFrom(identity), { name: 'Todo', domain: 'org.todo' });
});
