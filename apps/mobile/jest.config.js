/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Reanimated's own Jest setup: without it Worklets loads its native files and fails.
  resolver: 'react-native-reanimated/jest/resolver',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/__tests__/helpers/', '<rootDir>/android/', '<rootDir>/ios/'],
  // A sandbox left by an interrupted Stryker run holds a copy of every module.
  modulePathIgnorePatterns: ['<rootDir>/.stryker-tmp/'],
};
