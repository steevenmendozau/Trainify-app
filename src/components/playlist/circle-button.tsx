// Botón circular de 44 px con ícono de 16 px (Figma 210:587): fondo Neutral/800.
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable } from 'react-native';
import { makeStyles, useTheme } from '@/theme';


type Props = {
  icon: number;
  label: string;
  onPress: () => void;
  active?: boolean;
  loading?: boolean;
};

export function CircleButton({ icon, label, onPress, active, loading }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, busy: loading }}
      disabled={loading}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, active && styles.active, pressed && styles.pressed]}>
      {loading ? (
        <ActivityIndicator size="small" color={colors.neutral50} />
      ) : (
        <Image source={icon} style={styles.icon} tintColor={active ? colors.primary500 : colors.neutral50} />
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: 'rgba(255,20,78,0.16)' },
  pressed: { opacity: 0.7 },
  icon: { width: 16, height: 16 },
}));
