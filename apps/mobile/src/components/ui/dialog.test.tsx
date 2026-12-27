import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { PaperProvider } from 'react-native-paper';
import { Dialog } from './dialog';

// The dialog is drawn through Paper's portal, and fades in, which the test renderer never applies.
const hidden = { includeHiddenElements: true };

const dialog = (visible: boolean, onConfirm = jest.fn(), onDismiss = jest.fn()) => (
  <PaperProvider>
    <Dialog
      visible={visible}
      title="Delete the list?"
      message="This can't be undone."
      actions={[{ label: 'Delete', variant: 'destructive', onPress: onConfirm }]}
      onDismiss={onDismiss}
    />
  </PaperProvider>
);

describe('Dialog', () => {
  it('shows its title, message and actions', async () => {
    const onConfirm = jest.fn();
    await render(dialog(true, onConfirm));
    expect(screen.getByRole('header', { name: 'Delete the list?', ...hidden })).toBeTruthy();
    expect(screen.getByText("This can't be undone.", hidden)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete', ...hidden }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('takes no action that opens a route', () => {
    // @ts-expect-error an href would leave the dialog open
    const wrong = <Dialog visible title="Delete?" actions={[{ label: 'Open', href: '/' }]} onDismiss={jest.fn()} />;
    expect(wrong).toBeTruthy();
  });

  it('is dismissed by a press outside it', async () => {
    const onDismiss = jest.fn();
    await render(dialog(true, jest.fn(), onDismiss));
    // Paper's label for the backdrop, which its Dialog gives no way to translate.
    await fireEvent.press(screen.getByRole('button', { name: 'Close modal', ...hidden }));
    await act(() => new Promise((resolve) => setTimeout(resolve, 500)));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('shows nothing while not visible', async () => {
    await render(dialog(false));
    expect(screen.queryByText('Delete the list?', hidden)).toBeNull();
  });
});
