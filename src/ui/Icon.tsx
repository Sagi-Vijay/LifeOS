import { Text } from 'react-native';
import { useTheme } from './theme';

export const symbols = {
  leaf: 0xea35, home: 0xe88a, target: 0xe153, fitness: 0xeb43, food: 0xe56c,
  voice: 0xe029, book: 0xe865, moon: 0xe51c, analytics: 0xe26b, sparkle: 0xe65f,
  settings: 0xe8b8, calendar: 0xe935, bell: 0xe7f4, check: 0xe5ca, more: 0xe5d3,
  play: 0xe037, arrow: 0xe5c8, add: 0xe145, menu: 0xe5d2, close: 0xe5cd,
} as const;

export type IconName = keyof typeof symbols;

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const { color: palette } = useTheme();
  return <Text accessible={false} aria-hidden style={{
    fontFamily: 'LifeOSSymbols',
    fontSize: size,
    lineHeight: size + 3,
    color: color ?? palette.brand,
  }}>
    {String.fromCodePoint(symbols[name])}
  </Text>;
}
