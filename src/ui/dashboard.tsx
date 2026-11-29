import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { theme } from './system';
import { useTheme } from './theme';

export function Panel({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { color } = useTheme();
  return <View style={[styles.panel, {
    backgroundColor: color.paper,
    borderColor: color.isDark ? color.line : 'rgba(60, 60, 67, 0.08)',
  }, style]}>{children}</View>;
}

export function Label({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { color } = useTheme();
  return <Text style={[styles.label, { color: muted ? color.muted : color.ink }, muted && styles.muted]}>{children}</Text>;
}

export function PanelTitle({ children, icon, iconColor, badgeColor }: {
  children: ReactNode; icon?: IconName; iconColor?: string; badgeColor?: string;
}) {
  const { color } = useTheme();
  const tint = iconColor ?? color.brand;
  return <View style={styles.headingRow}>
    {icon && (badgeColor
      ? <View style={[styles.badge, { backgroundColor: badgeColor }]}><Icon name={icon} size={15} color="#FFFFFF" /></View>
      : <Icon name={icon} size={19} color={tint} />)}
    <Text accessibilityRole="header" style={[styles.title, { color: color.ink }]}>{children}</Text>
  </View>;
}

export function DashboardAction({ label, icon, onPress, subtle = false }: {
  label: string; icon: IconName; onPress: () => void; subtle?: boolean;
}) {
  const { color } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [
      styles.action,
      { backgroundColor: subtle ? color.soft : color.brand },
      pressed && { opacity: 0.8 },
    ]}>
    <Icon name={icon} size={17} color={subtle ? color.brand : '#FFFFFF'} />
    <Text style={[styles.actionLabel, { color: subtle ? color.brand : '#FFFFFF' }]}>{label}</Text>
  </Pressable>;
}

export function Banner({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const { color } = useTheme();
  return <View style={[styles.banner, {
    backgroundColor: color.paper,
    borderColor: color.isDark ? color.line : 'rgba(60, 60, 67, 0.08)',
    minHeight: compact ? 116 : 132,
  }]}>
    <View style={[styles.bannerAccent, { backgroundColor: color.brand }]} />
    <View style={styles.bannerContent}>{children}</View>
  </View>;
}

export function ProgressBar({ value, color: fillColor }: { value: number; color?: string }) {
  const { color } = useTheme();
  const bounded = Math.max(0, Math.min(1, value));
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(100 * bounded) }}
    style={[styles.track, { backgroundColor: color.softNeutral }]}>
    <View style={[styles.fill, { width: `${bounded * 100}%`, backgroundColor: fillColor ?? color.brand }]} />
  </View>;
}

function RingLayer({ radius, size, thickness, value, activeColor, trackColor }: {
  radius: number; size: number; thickness: number; value: number; activeColor: string; trackColor: string;
}) {
  const center = size / 2;
  const segments = 48;
  const bounded = Math.max(0, Math.min(1, value));
  const filledSegments = Math.round(bounded * segments);
  return <>
    {Array.from({ length: segments }, (_, index) => {
      const angle = index / segments * Math.PI * 2 - Math.PI / 2;
      const isFilled = index < filledSegments;
      return <View key={index} style={{
        position: 'absolute',
        width: thickness,
        height: thickness,
        borderRadius: thickness / 2,
        backgroundColor: isFilled ? activeColor : trackColor,
        left: center + Math.cos(angle) * radius - thickness / 2,
        top: center + Math.sin(angle) * radius - thickness / 2,
      }} />;
    })}
  </>;
}

export function ProgressRing({ value, color: ringColor }: { value: number; color?: string }) {
  const { color } = useTheme();
  const size = 60;
  const active = ringColor ?? color.move;
  const track = color.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(120,120,128,0.16)';
  return <View accessible accessibilityRole="progressbar"
    accessibilityValue={{ min: 0, max: 100, now: Math.round(Math.max(0, Math.min(1, value)) * 100) }}
    style={{ width: size, height: size }}>
    <RingLayer radius={24} size={size} thickness={7} value={value} activeColor={active} trackColor={track} />
  </View>;
}

export function ActivityRings({ move, exercise, stand }: { move: number; exercise: number; stand: number }) {
  const { color } = useTheme();
  const size = 86;
  const trackMove = color.isDark ? 'rgba(250,17,79,0.22)' : 'rgba(250,17,79,0.16)';
  const trackEx = color.isDark ? 'rgba(48,209,88,0.22)' : 'rgba(52,199,89,0.16)';
  const trackStand = color.isDark ? 'rgba(100,210,255,0.22)' : 'rgba(0,199,190,0.18)';
  return <View accessible accessibilityRole="progressbar"
    accessibilityLabel={`Activity rings: schedule ${Math.round(move * 100)}%, training ${Math.round(exercise * 100)}%, nutrition ${Math.round(stand * 100)}%`}
    style={{ width: size, height: size }}>
    <RingLayer radius={37} size={size} thickness={8} value={move} activeColor={color.move} trackColor={trackMove} />
    <RingLayer radius={27} size={size} thickness={8} value={exercise} activeColor={color.exercise} trackColor={trackEx} />
    <RingLayer radius={17} size={size} thickness={8} value={stand} activeColor={color.stand} trackColor={trackStand} />
  </View>;
}

export const styles = StyleSheet.create({
  panel: {
    borderRadius: 18,
    padding: 16,
    gap: 10,
    minWidth: 0,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 1,
  },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { width: 26, height: 26, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: theme.font.display, fontSize: 17, letterSpacing: -0.3, flexShrink: 1 },
  label: { fontFamily: theme.font.strong, fontSize: 13, flexShrink: 1 },
  muted: { fontFamily: theme.font.regular },
  action: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 6,
    flexDirection: 'row',
  },
  subtle: {},
  actionLabel: { fontFamily: theme.font.strong, fontSize: 13, flexShrink: 1 },
  banner: {
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 10,
    elevation: 1,
  },
  bannerAccent: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 5 },
  bannerContent: { padding: 20, paddingLeft: 24, gap: 8 },
  track: { height: 7, borderRadius: 8, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 8 },
});
