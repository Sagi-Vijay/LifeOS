import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { baseTheme, lightPalette, useTheme } from './theme';

export const theme = {
  color: lightPalette,
  ...baseTheme,
};

export function Card({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return <View style={[styles.card, { backgroundColor: color.paper, borderColor: color.line }]}>{children}</View>;
}

export function Heading({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return <Text accessibilityRole="header" style={[styles.heading, { color: color.ink }]}>{children}</Text>;
}

export function Section({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return <Text accessibilityRole="header" style={[styles.section, { color: color.ink }]}>{children}</Text>;
}

export function Copy({ children, error = false }: { children: ReactNode; error?: boolean }) {
  const { color } = useTheme();
  return <Text accessibilityRole={error ? 'alert' : undefined}
    style={[styles.copy, { color: error ? color.error : color.muted }]}>{children}</Text>;
}

export function Button({ label, onPress, secondary = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean;
}) {
  const { color } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      styles.button,
      { backgroundColor: secondary ? color.soft : color.brand },
      (pressed || disabled) && styles.dim,
    ]}>
    <Text style={[styles.buttonText, { color: secondary ? color.brand : '#FFFFFF' }]}>{label}</Text>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { color } = useTheme();
  return <View style={{ gap: 5 }}>
    <Text style={[styles.label, { color: color.ink }]}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={color.muted}
      style={[styles.field, { color: color.ink, borderColor: color.line, backgroundColor: color.softNeutral }]}
      {...props} />
  </View>;
}

export const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: theme.space.large,
    gap: theme.space.medium,
  },
  heading: { fontSize: theme.type.display, fontFamily: theme.font.display, letterSpacing: -0.9 },
  section: { fontSize: theme.type.title, fontFamily: theme.font.display, letterSpacing: -0.4 },
  copy: { fontFamily: theme.font.regular, fontSize: theme.type.body, lineHeight: 22 },
  label: { fontFamily: theme.font.strong, fontSize: 13 },
  button: {
    borderRadius: 12,
    minHeight: 44,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: {},
  buttonText: { fontFamily: theme.font.strong, fontSize: 14, textAlign: 'center' },
  secondaryText: {},
  dim: { opacity: 0.6 },
  field: {
    fontFamily: theme.font.regular,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: theme.type.body,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.space.small },
  stack: { gap: theme.space.medium },
});
