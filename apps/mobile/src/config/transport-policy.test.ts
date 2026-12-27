const policyIn = (isDevBuild: boolean): boolean => {
  let allowsHttp = false;
  jest.isolateModules(() => {
    jest.doMock('./build', () => ({ isDevBuild }));
    allowsHttp = require('./transport-policy').allowsHttp;
  });
  return allowsHttp;
};

describe('allowsHttp', () => {
  it('is false in a release build', () => {
    expect(policyIn(false)).toBe(false);
  });

  it('is true in a development build', () => {
    expect(policyIn(true)).toBe(true);
  });
});
