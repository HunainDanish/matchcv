import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// "Recruiter's markup": paper on a desk, ink, red pen, yellow highlighter.
// Dark mode is the same desk at night: the highlighter stays yellow and keeps dark text on it.
export const light = {
  desk: '#DFE5EB',
  paper: '#FFFFFF',
  edge: '#C5CFDA',
  stack: '#B3BFCC',
  ink: '#1C2B3D',
  inkPressed: '#2C3F56',
  onInk: '#FFFFFF',
  pencil: '#5F6C7E',
  soft: '#3C4A5C',
  rule: '#E7ECF1',
  pen: '#D22B3C',
  highlight: '#F7E463',
  onHighlight: '#1C2B3D',
  good: '#1F7A4D',
};

export type Palette = typeof light;

export const dark: Palette = {
  desk: '#0E1620',
  paper: '#18222E',
  edge: '#2B394A',
  stack: '#05090E',
  ink: '#E7ECF2',
  inkPressed: '#C9D3DE',
  onInk: '#0E1620',
  pencil: '#95A3B5',
  soft: '#C2CCD8',
  rule: '#243142',
  pen: '#FF5C6C',
  highlight: '#F2DD55',
  onHighlight: '#1C2B3D',
  good: '#4CC38A',
};

export const F = {
  regular: 'SchibstedGrotesk_400Regular',
  medium: 'SchibstedGrotesk_500Medium',
  semibold: 'SchibstedGrotesk_600SemiBold',
  heavy: 'SchibstedGrotesk_800ExtraBold',
  black: 'SchibstedGrotesk_900Black',
  pen: 'Kalam_400Regular',
  penBold: 'Kalam_700Bold',
};

export type ThemePref = 'system' | 'light' | 'dark';

const PREF_KEY = 'matchcv.theme';

interface ThemeValue {
  c: Palette;
  isDark: boolean;
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>('system');

  useEffect(() => {
    AsyncStorage.getItem(PREF_KEY).then((v) => {
      if (v === 'light' || v === 'dark' || v === 'system') setPrefState(v);
    });
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const isDark = pref === 'system' ? system === 'dark' : pref === 'dark';
    return {
      c: isDark ? dark : light,
      isDark,
      pref,
      setPref: (p) => {
        setPrefState(p);
        AsyncStorage.setItem(PREF_KEY, p);
      },
    };
  }, [pref, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(ThemeContext);
  if (!v) throw new Error('useTheme must be used inside ThemeProvider');
  return v;
}

/** Build a stylesheet from the current palette, memoised per theme. */
export function useStyles<T>(make: (c: Palette) => T): T {
  const { c } = useTheme();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => make(c), [c]);
}
