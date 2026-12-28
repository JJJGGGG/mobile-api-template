import { e2eCommand } from './e2e';

const identity = { displayName: 'Sample App', slug: 'sample-app', scheme: 'sample', appId: 'org.sample.app' };

describe('e2eCommand', () => {
  it('builds the release of the e2e variant under its own id', () => {
    expect(e2eCommand('build', identity)).toEqual({
      command: 'expo',
      args: ['run:android', '--variant', 'release', '--no-bundler', '--app-id', 'org.sample.app.e2e'],
      env: { BUILD_VARIANT: 'e2e' },
    });
  });

  it('gives the Maestro flows the e2e id and scheme', () => {
    expect(e2eCommand('test', identity)).toEqual({
      command: 'maestro',
      args: ['test', '-e', 'APP_ID=org.sample.app.e2e', '-e', 'SCHEME=sample-e2e', '.maestro'],
      env: { MAESTRO_CLI_NO_ANALYTICS: '1' },
    });
  });

  it('passes further arguments on to the tool', () => {
    expect(e2eCommand('build', identity, ['--device', 'phone']).args.slice(-2)).toEqual(['--device', 'phone']);
    expect(e2eCommand('test', identity, ['--format', 'junit']).args.slice(-3)).toEqual(['--format', 'junit', '.maestro']);
  });

  it('rejects an unknown task', () => {
    expect(() => e2eCommand('deploy', identity)).toThrow('build or test');
  });
});
