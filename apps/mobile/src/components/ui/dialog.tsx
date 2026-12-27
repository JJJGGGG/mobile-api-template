import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions } from 'react-native';
import { Dialog as PaperDialog, Portal } from 'react-native-paper';
import { dialogBodyShare } from '@/theme';
import { AppText } from './app-text';
import { Button, type ButtonProps } from './button';
import { Stack } from './stack';

type DialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  /** Drawn as our Buttons, in this order. None opens a route, which would leave the dialog open. */
  actions: Extract<ButtonProps, { onPress: () => void }>[];
  onDismiss: () => void;
};

export function Dialog({ visible, title, message, children, actions, onDismiss }: DialogProps) {
  const { height } = useWindowDimensions();
  return (
    <Portal>
      <PaperDialog visible={visible} onDismiss={onDismiss}>
        <PaperDialog.Content>
          <Stack gap={4}>
            {/* Scrolls, so long content or large text never pushes the actions off the screen. */}
            <ScrollView style={{ maxHeight: height * dialogBodyShare }}>
              <Stack gap={4}>
                <AppText variant="title" accessibilityRole="header">
                  {title}
                </AppText>
                {message && <AppText tone="secondary">{message}</AppText>}
                {children}
              </Stack>
            </ScrollView>
            <Stack direction="horizontal" gap={2} justify="flex-end" wrap>
              {actions.map((action) => (
                <Button key={action.label} {...action} />
              ))}
            </Stack>
          </Stack>
        </PaperDialog.Content>
      </PaperDialog>
    </Portal>
  );
}
