import type { ReactNode } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Copy, Heading, styles } from './system';
import { useTheme } from './theme';

export function Page({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { color, wide: breakpoint } = useTheme();
  const wide = useWindowDimensions().width >= breakpoint;
  return <ScrollView keyboardShouldPersistTaps="handled"
    style={{ backgroundColor: color.canvas }}
    contentContainerStyle={{ padding: wide ? 32 : 16 }}>
    <View style={[styles.stack, { width: '100%', maxWidth: 1200, alignSelf: 'center' }]}>
      <View style={{ gap: 4 }}><Heading>{title}</Heading><Copy>{subtitle}</Copy></View>
      {children}
    </View>
  </ScrollView>;
}
