// Campo de texto (Figma: "Background+Border" — fondo Neutral/800, radio 14, padding 15×14, ícono 19 px).
// Si `secure` es true muestra el botón del ojo para ver/ocultar la contraseña.
import { Image, type ImageSource } from 'expo-image';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  icon?: ImageSource | number;
  /** Unidad a la derecha del valor (cm, kg, años…) */
  suffix?: string;
  /** Algunos íconos del diseño van atenuados (Registro usa 56 % de opacidad) */
  iconOpacity?: number;
  secure?: boolean;
  error?: string;
};

export function TextField({ icon, iconOpacity = 1, suffix, secure = false, error, ...inputProps }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.wrapper}>
      <View style={[styles.field, !!error && styles.fieldError]}>
        {icon !== undefined && (
          <View style={styles.iconBox}>
            <Image source={icon} style={[styles.icon, { opacity: iconOpacity }]} contentFit="contain" tintColor={colors.neutral50} />
          </View>
        )}
        <TextInput
          placeholderTextColor={colors.neutral500}
          selectionColor={colors.primary500}
          secureTextEntry={secure && hidden}
          style={styles.input}
          {...inputProps}
        />
        {!!suffix && <Text style={styles.suffix}>{suffix}</Text>}
        {secure && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? t.ui.showPassword : t.ui.hidePassword}
            hitSlop={10}
            onPress={() => setHidden((h) => !h)}>
            <Image
              source={require('@/assets/figma/icon-eye.svg')}
              style={[styles.icon, !hidden && styles.eyeActive]}
              contentFit="contain" tintColor={colors.neutral400}
            />
          </Pressable>
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrapper: { width: '100%', gap: 6 },
  field: {
    backgroundColor: colors.neutral800,
    borderRadius: radii.md,
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  fieldError: { borderColor: colors.primary500 },
  iconBox: { width: 19, height: 19, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 19, height: 19 },
  eyeActive: { opacity: 0.5 },
  input: {
    flex: 1,
    minWidth: 0, // en web el <input> tiene ancho mínimo propio y empujaría el sufijo fuera del campo
    // web: sin el borde de enfoque del navegador (el campo ya marca errores con borde rojo)
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
    ...typography.bodyMdRegular,
    color: colors.neutral100,
    paddingVertical: 1,
    paddingHorizontal: 2,
  },
  suffix: { ...typography.bodyMdMedium, color: colors.neutral400 },
  error: { ...typography.bodySmMedium, color: colors.primary300, paddingHorizontal: 4 },
}));
