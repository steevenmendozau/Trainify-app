// Tema claro / oscuro. El usuario elige "Sistema", "Claro" u "Oscuro" (se recuerda entre sesiones);
// con "Sistema" se sigue la apariencia del teléfono. Las pantallas no leen la paleta directo:
//   - en estilos:  const useStyles = makeStyles((colors) => ({ … }))  y  const styles = useStyles()
//   - en props:    const { colors } = useTheme()   (tintColor, placeholderTextColor, degradados…)
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import { secureStorage } from '@/lib/secure-storage';
import { darkColors, lightColors, type Palette } from '@/theme/tokens';

export type Scheme = 'light' | 'dark';
export type ThemePreference = 'system' | Scheme;

type ThemeState = {
  colors: Palette;
  /** Tema que se está mostrando */
  scheme: Scheme;
  /** Lo que eligió el usuario */
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const STORAGE_KEY = 'trainify.theme';
const palettes: Record<Scheme, Palette> = { dark: darkColors, light: lightColors };

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    secureStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') setPreferenceState(saved);
    });
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    secureStorage.setItem(STORAGE_KEY, next);
  }, []);

  // El diseño original es oscuro: si el sistema no informa nada, se queda en oscuro
  const scheme: Scheme = preference === 'system' ? (system === 'light' ? 'light' : 'dark') : preference;

  const value = useMemo(
    () => ({ colors: palettes[scheme], scheme, preference, setPreference }),
    [scheme, preference, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}

/**
 * Reemplazo de StyleSheet.create para estilos que dependen del tema. Se crean las dos hojas una
 * sola vez, al cargar el archivo; el hook solo elige cuál devolver.
 *
 *   const useStyles = makeStyles((colors) => ({ root: { backgroundColor: colors.neutral900 } }));
 *   function Pantalla() { const styles = useStyles(); … }
 */
// StyleSheet.NamedStyles desapareció de los tipos de React Native 0.88 (SDK 58): este es su equivalente
type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

export function makeStyles<T extends NamedStyles>(factory: (colors: Palette) => T) {
  const sheets: Record<Scheme, T> = {
    dark: StyleSheet.create(factory(darkColors)),
    light: StyleSheet.create(factory(lightColors)),
  };
  return function useStyles(): T {
    return sheets[useTheme().scheme];
  };
}
