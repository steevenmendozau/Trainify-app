// Botón principal del sistema de diseño (Figma: "Background" 335×56, radio 16).
//   primary → relleno Primary/500      ghost → borde rgba(250,250,250,0.32)
//   secondary → relleno Neutral/800 (Figma 102:2398, "Hecho" del resumen de sesión)
// icon: ícono de 16 px a la izquierda del texto, teñido del mismo color que el texto.
import { Image, type ImageSource } from 'expo-image';
import { ActivityIndicator, Pressable, Text, View, type PressableProps } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: 'primary' | 'ghost' | 'secondary';
  loading?: boolean;
  icon?: ImageSource;
};

export function Button({ title, variant = 'primary', loading = false, icon, disabled, style, ...rest }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const labelColor = variant === 'primary' ? colors.onPrimary : colors.neutral50;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        styles[variant],
        state.pressed && styles.pressed,
        isDisabled && !loading && styles.disabled,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <View style={styles.content}>
          {icon && <Image source={icon} style={styles.icon} tintColor={labelColor} />}
          <Text style={[styles.label, { color: labelColor }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  base: {
    height: 56,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  primary: { backgroundColor: colors.primary500 },
  ghost: { borderWidth: 1, borderColor: colors.borderGhost },
  secondary: { backgroundColor: colors.neutral800 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 16, height: 16 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  label: { ...typography.button },
}));
