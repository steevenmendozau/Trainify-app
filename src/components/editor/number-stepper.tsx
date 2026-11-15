// Campo numérico del editor de rutinas: etiqueta, − [valor editable] + y error (RF-08).
// Mismo lenguaje que session/stepper (botones 30 px Neutral/700, valor Clash 16), pero aquí el valor
// también se escribe y puede quedar vacío (peso opcional). Los botones son hermanos del campo.
import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import { fontFamilies, radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  /** "s", "kg"… */
  unit?: string;
  /** Permite decimales (peso: 72.5) */
  decimal?: boolean;
  /** Texto cuando está vacío (p. ej. "—" en el peso opcional) */
  placeholder?: string;
  error?: string;
};

const format = (v: number | null) => (v === null ? '' : String(v));

export function NumberStepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  unit,
  decimal = false,
  // "—" y no "0": un campo vacío no debe parecer un valor
  placeholder = '—',
  error,
}: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  // Mientras se escribe se respeta el texto tal cual ("72." o vacío); al salir vuelve al valor formateado
  const [typing, setTyping] = useState<string | null>(null);

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  const bump = (delta: number) => onChange(clamp((value ?? (delta > 0 ? min - step : min)) + delta));

  const onChangeText = (text: string) => {
    const cleaned = decimal ? text.replace(',', '.').replace(/[^0-9.]/g, '') : text.replace(/[^0-9]/g, '');
    setTyping(cleaned);
    if (cleaned === '') return onChange(null);
    const n = Number(cleaned);
    // "72." todavía no es un número completo: se espera al siguiente dígito
    if (!Number.isNaN(n) && !cleaned.endsWith('.')) onChange(n);
  };

  const atMin = value !== null && value <= min;
  const atMax = value !== null && value >= max;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.editor.decrease(label.toLowerCase())}
          disabled={atMin || value === null}
          onPress={() => bump(-step)}
          hitSlop={4}
          style={({ pressed }) => [styles.button, pressed && styles.pressed, (atMin || value === null) && styles.disabled]}>
          <Image source={require('@/assets/figma/icon-minus.svg')} style={styles.icon} tintColor={colors.neutral50} />
        </Pressable>

        <View style={[styles.valueBox, !!error && styles.valueBoxError]}>
          <TextInput
            value={typing ?? format(value)}
            onChangeText={onChangeText}
            onFocus={() => setTyping(format(value))}
            onBlur={() => setTyping(null)}
            keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
            placeholder={placeholder}
            placeholderTextColor={colors.neutral500}
            selectionColor={colors.primary500}
            selectTextOnFocus
            maxLength={decimal ? 6 : 4}
            accessibilityLabel={label}
            style={styles.input}
          />
          {!!unit && <Text style={styles.unit}>{unit}</Text>}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.editor.increase(label.toLowerCase())}
          disabled={atMax}
          onPress={() => bump(step)}
          hitSlop={4}
          style={({ pressed }) => [styles.button, pressed && styles.pressed, atMax && styles.disabled]}>
          <Image source={require('@/assets/figma/icon-plus-sm.svg')} style={styles.icon} tintColor={colors.neutral50} />
        </Pressable>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { gap: 6 },
  // En mayúsculas como las etiquetas de los formularios ("NOMBRE *"); el lector de pantalla usa `label` tal cual
  label: { ...typography.overline, fontSize: 10, letterSpacing: 1.5, color: colors.neutral500, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  button: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
  icon: { width: 12, height: 12 },
  valueBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minWidth: 56,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: radii.xs,
    backgroundColor: colors.neutral900,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  valueBoxError: { borderColor: colors.primary500 },
  input: {
    minWidth: 0, // en web el <input> tiene ancho mínimo propio
    width: 40,
    textAlign: 'center',
    padding: 0,
    fontFamily: fontFamilies.clashSemibold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.16,
    color: colors.neutral50,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  unit: { ...typography.bodySmRegular, fontSize: 11, color: colors.neutral400 },
  error: { ...typography.bodySmMedium, fontSize: 12, color: colors.primary300, maxWidth: 160 },
}));
