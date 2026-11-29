import { Slot, usePathname, useRouter } from 'expo-router';
import { useFonts } from 'expo-font';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../src/data/session';
import { Icon } from '../src/ui/Icon';
import { navigation } from '../src/ui/navigation';
import { ThemeProvider, useTheme } from '../src/ui/theme';

const mobileItems = [0, 2, 3, 1, 8];

function AppShell() {
  const router = useRouter();
  const path = usePathname();
  const { color, font, resolved, wide: breakpoint, toggle } = useTheme();
  const wide = useWindowDimensions().width >= breakpoint;
  const [expanded, setExpanded] = useState(false);

  function destination(index: number, compact: boolean) {
    const item = navigation[index];
    const selected = path === item.href;
    const iconColor = selected ? color.brand : color.muted;
    const labelColor = selected ? color.brand : (compact ? color.muted : color.ink);
    return <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label}
      accessibilityState={{ selected }}
      onPress={() => { setExpanded(false); router.replace(item.href); }}
      style={({ pressed }) => [
        compact ? styles.tab : styles.railItem,
        selected && { backgroundColor: color.soft },
        pressed && { opacity: 0.75 },
      ]}>
      <Icon name={item.icon} size={compact ? 20 : 19} color={iconColor} />
      <Text numberOfLines={1} style={[
        compact ? styles.tabLabel : styles.navLabel,
        { fontFamily: font.strong, color: labelColor },
      ]}>
        {compact ? item.short : item.label}
      </Text>
    </Pressable>;
  }

  const brand = <View style={styles.brand}>
    <View style={[styles.brandBadge, { backgroundColor: color.move }]}>
      <Icon name="leaf" size={18} color="#FFFFFF" />
    </View>
    <Text style={[styles.brandText, { color: color.ink, fontFamily: font.display }]}>LifeOS</Text>
  </View>;

  const themeToggle = <Pressable
    accessibilityRole="button"
    accessibilityLabel={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    onPress={toggle}
    style={({ pressed }) => [
      styles.themeBtn,
      { backgroundColor: color.softNeutral, borderColor: color.line },
      pressed && { opacity: 0.75 },
    ]}>
    <Icon name="moon" size={15} color={color.brand} />
    <Text style={{ color: color.ink, fontFamily: font.strong, fontSize: 12 }}>
      {resolved === 'dark' ? 'Dark' : 'Light'}
    </Text>
  </Pressable>;

  return <>
    <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
    <SafeAreaView style={[styles.shell, { backgroundColor: color.canvas }, wide && styles.wide]}>
      {wide ? (
        <View style={[styles.rail, { backgroundColor: color.sidebar, borderRightColor: color.line }]}>
          {brand}
          <Text style={[styles.brandSubtitle, { color: color.muted, fontFamily: font.regular }]}>
            Health &amp; Training
          </Text>
          <ScrollView contentContainerStyle={styles.railList}>
            {navigation.map((_, index) => destination(index, false))}
          </ScrollView>
          <View style={styles.railFooterRow}>
            {themeToggle}
            <Text style={[styles.railFooter, { color: color.muted, fontFamily: font.regular }]}>Local device</Text>
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.mobileHeader, { backgroundColor: color.paper, borderBottomColor: color.line }]}>
            <View>{brand}</View>
            <View style={styles.mobileActions}>
              {themeToggle}
              <Pressable accessibilityRole="button" accessibilityLabel={expanded ? 'Close navigation' : 'More sections'}
                accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} style={styles.menu}>
                <Icon name={expanded ? 'close' : 'menu'} color={color.ink} />
              </Pressable>
            </View>
          </View>
          {expanded && (
            <ScrollView style={[styles.mobileMenu, { backgroundColor: color.paper, borderBottomColor: color.line }]}
              contentContainerStyle={styles.railList}>
              {navigation.map((_, index) => destination(index, false))}
            </ScrollView>
          )}
        </>
      )}
      <View style={[styles.body, { backgroundColor: color.canvas }]}><Slot /></View>
      {!wide && (
        <View style={[styles.bottom, { backgroundColor: color.paper, borderTopColor: color.line }]}>
          {mobileItems.map((index) => destination(index, true))}
        </View>
      )}
    </SafeAreaView>
  </>;
}

export default function Layout() {
  const [loaded, fontError] = useFonts({
    Inter: require('../assets/fonts/Inter-Regular.ttf'),
    InterSemi: require('../assets/fonts/Inter-SemiBold.ttf'),
    JakartaBold: require('../assets/fonts/PlusJakartaSans-Bold.ttf'),
    LifeOSSymbols: require('@expo-google-fonts/material-symbols/400Regular/MaterialSymbols_400Regular.ttf'),
  });

  useEffect(() => {
    if (Platform.OS === 'web' && !__DEV__ && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch((error) => console.warn('LifeOS offline setup:', error));
    }
  }, []);

  if (!loaded && !fontError) return <View style={styles.loading}><Text>Opening LifeOS…</Text></View>;

  return <ThemeProvider>
    <SafeAreaProvider>
      <SessionProvider>
        <AppShell />
      </SessionProvider>
    </SafeAreaProvider>
  </ThemeProvider>;
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  wide: { flexDirection: 'row' },
  loading: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#F2F2F7' },
  body: { flex: 1, minWidth: 0 },
  rail: { width: 236, padding: 18, borderRightWidth: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  brandText: { fontSize: 22, letterSpacing: -0.6 },
  brandSubtitle: { fontSize: 11, marginLeft: 40, marginTop: 2 },
  railList: { gap: 4, paddingVertical: 16 },
  railItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, minHeight: 42, borderRadius: 11 },
  navLabel: { flexShrink: 1, fontSize: 13 },
  railFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 },
  railFooter: { fontSize: 11 },
  themeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 34,
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    minHeight: 56,
    borderBottomWidth: 1,
  },
  mobileActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menu: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  mobileMenu: { maxHeight: 300, paddingHorizontal: 16, borderBottomWidth: 1 },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 5,
    borderTopWidth: 1,
  },
  tab: { flex: 1, minHeight: 48, paddingVertical: 4, marginHorizontal: 3, borderRadius: 10, gap: 2, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 10 },
});
