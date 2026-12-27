import { render, screen } from '@testing-library/react-native';
import { ProgressBar } from './progress-bar';

const bar = () => screen.getByRole('progressbar', { name: 'Upload' });

describe('ProgressBar', () => {
  it('says how far it is', async () => {
    await render(<ProgressBar accessibilityLabel="Upload" progress={0.4} />);
    expect(bar().props.accessibilityValue).toEqual({ min: 0, max: 100, now: 40 });
  });

  it('gives no value while indeterminate', async () => {
    await render(<ProgressBar accessibilityLabel="Upload" />);
    expect(bar().props.accessibilityValue).toEqual({});
  });
});
