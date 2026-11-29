import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Palette {
  canvas: string;
  paper: string;
  ink: string;
  muted: string;
  forest: string;
  brand: string;
  mint: string;
  line: string;
  soft: string;
  softNeutral: string;
  error: string;
  sidebar: string;
  move: string;
  exercise: string;
  stand: string;
  sleep: string;
  energy: string;
  warningBg: string;
  warningBorder: string;
  warningText: string;
  isDark: boolean;
}

export const lightPalette: Palette = {
  canvas: '#F2F2F7',
  paper: '#FFFFFF',
  ink: '#1C1C1E',
  muted: '#6E6E73',
  forest: '#007AFF',
  brand: '#007AFF',
  mint: '#D1E7FF',
  line: '#E5E5EA',
  soft: '#E8F2FF',
  softNeutral: '#F2F2F7',
  error: '#FF3B30',
  sidebar: '#FFFFFF',
  move: '#FA114F',
  exercise: '#34C759',
  stand: '#00C7BE',
  sleep: '#5856D6',
  energy: '#FF9500',
  warningBg: '#FFF4E5',
  warningBorder: '#FF9500',
  warningText: '#8A4300',
  isDark: false,
};

export const darkPalette: Palette = {
  canvas: '#000000',
  paper: '#1C1C1E',
  ink: '#FFFFFF',
  muted: '#98989D',
  forest: '#0A84FF',
  brand: '#0A84FF',
  mint: '#1D3A5F',
  line: '#38383A',
  soft: '#1B2D45',
  softNeutral: '#2C2C2E',
  error: '#FF453A',
  sidebar: '#1C1C1E',
  move: '#FA114F',
  exercise: '#30D158',
  stand: '#64D2FF',
  sleep: '#5E5CE6',
  energy: '#FF9F0A',
  warningBg: '#2C2111',
  warningBorder: '#FF9F0A',
  warningText: '#FFD08A',
  isDark: true,
};

export const baseTheme = {
  font: { regular: 'Inter', strong: 'InterSemi', display: 'JakartaBold' },
  space: { small: 8, medium: 16, large: 24, extra: 36 },
  radius: 18,
  type: { body: 15, title: 20, display: 32 },
  wide: 820,
};

const STORAGE_KEY = 'lifeos-theme-mode';

function readStoredMode(): ThemeMode {
  if (Platform.OS !== 'web') return 'light';
  try {
    const saved = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // Ignore storage read errors in restricted contexts.
  }
  return 'light';
}

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: 'light' | 'dark';
  color: Palette;
  font: typeof baseTheme.font;
  space: typeof baseTheme.space;
  radius: number;
  type: typeof baseTheme.type;
  wide: number;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  resolved: 'light',
  color: lightPalette,
  ...baseTheme,
  setMode: () => {},
  toggle: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');

  useEffect(() => {
    setModeState(readStoredMode());
  }, []);

  function setMode(next: ThemeMode) {
    setModeState(next);
    if (Platform.OS === 'web') {
      try { globalThis.localStorage?.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
    }
  }

  const resolved: 'light' | 'dark' = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  const color = resolved === 'dark' ? darkPalette : lightPalette;

  function toggle() {
    setMode(resolved === 'dark' ? 'light' : 'dark');
  }

  return (
    <ThemeContext.Provider value={{ mode, resolved, color, ...baseTheme, setMode, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
