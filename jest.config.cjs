// jest.config.cjs
module.exports = {
  testEnvironment: 'jest-environment-jsdom',

  // Runs after the test framework (jest globals, expect, etc.) is installed.
  // Used here to load @testing-library/jest-dom matchers.
  setupFilesAfterEnv: ['./jest.setup.cjs'],

  transform: {
    '^.+\\.[jt]sx?$': 'babel-jest',
  },

  moduleFileExtensions: ['js', 'jsx'],

  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/__mocks__/styleMock.cjs',
    '\\.(png|jpg|jpeg|gif|svg)$': '<rootDir>/__mocks__/fileMock.cjs',
  },

  testMatch: ['<rootDir>/src/**/*.test.(js|jsx)'],
};