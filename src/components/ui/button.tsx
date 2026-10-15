// Botón principal del sistema de diseño (Figma: "Background" 335×56, radio 16).
//   primary → relleno Primary/500      ghost → borde rgba(250,250,250,0.32)
import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: 'primary' | 'ghost';
  loading?: boolean;
};

export function Button({ title, variant = 'primary', loading = false, disabled, style, ...rest }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        variant === 'primary' ? styles.primary : styles.ghost,
        state.pressed && styles.pressed,
        isDisabled && !loading && styles.disabled,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}>
      {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={[styles.label, variant === 'primary' && styles.labelOnPrimary]}>{title}</Text>}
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
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
  label: { ...typography.button, color: colors.neutral50 },
  labelOnPrimary: { color: colors.onPrimary },
}));
