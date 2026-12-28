// What the form fields share. Internal to ui/.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { TextInput, type TextInputProps } from 'react-native-paper';
import { space, type } from '@/theme';
import { AppText } from './app-text';
import { useAnnouncement } from './use-announcement';

/** Paper's outlined input. What it holds never becomes a link or other detected data. */
export function FieldInput(props: Omit<TextInputProps, 'mode' | 'dataDetectorTypes' | 'maxFontSizeMultiplier' | 'style'>) {
  return (
    <TextInput
      {...props}
      mode="outlined"
      dataDetectorTypes="none"
      // Paper caps text scaling at 1.5 by default; 0 removes the cap.
      maxFontSizeMultiplier={0}
      style={styles.input}
    />
  );
}

type FieldProps = {
  children: ReactNode;
  helper?: string;
  /** Replaces the helper, and is announced. */
  error?: string;
};

/** A field with its helper or error text under it. */
export function Field({ children, helper, error }: FieldProps) {
  const message = error ?? helper;
  useAnnouncement(error);
  return (
    <View>
      {children}
      {/* Always mounted: Android may not announce a live region that appears with its text. Not
      Paper's HelperText, which caps text scaling. */}
      <View accessibilityLiveRegion="polite">
        {message && (
          <AppText variant="caption" tone={error ? 'danger' : 'secondary'} style={styles.message}>
            {message}
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // No lineHeight: a native text input places its text badly when one is set.
  input: { ...type.body, lineHeight: undefined },
  message: { paddingHorizontal: space[2], paddingTop: space[1] },
});
