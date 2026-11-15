// Tarjeta seleccionable del onboarding (Figma 127:696, "Background+Border").
//   normal:  fondo Neutral/800, borde 7 % blanco, texto Neutral/100
//   activa:  fondo Primary/100, borde Primary/500, texto Neutral/900, check rojo de 22 px a la derecha
//            (el borde no está en Figma: sin él, en el tema claro la opción elegida se confundía con el fondo)
import { Image } from 'expo-image';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

type Props = {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  /** checkbox para selección múltiple, radio para única */
  role?: 'checkbox' | 'radio';
  style?: StyleProp<ViewStyle>;
};

export function OptionCard({ label, description, selected, onPress, role = 'checkbox', style }: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, selected && styles.cardActive, pressed && styles.pressed, style]}>
      <View style={styles.texts}>
        <Text style={[styles.label, selected && styles.labelActive]}>{label}</Text>
        {!!description && <Text style={[styles.description, selected && styles.descriptionActive]}>{description}</Text>}
      </View>
      {selected && (
        <View style={styles.check}>
          <Image source={require('@/assets/figma/icon-check.svg')} style={styles.checkIcon} />
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    minHeight: 59,
    justifyContent: 'center',
    paddingHorizontal: 15,
    paddingTop: 19,
    paddingBottom: 20,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  cardActive: { backgroundColor: colors.primary100, borderColor: colors.primary500 },
  pressed: { opacity: 0.85 },
  texts: { paddingRight: 30, gap: 4 },
  label: { ...typography.bodyMdBold, color: colors.neutral100 },
  labelActive: { color: colors.onPrimarySoft },
  description: { ...typography.bodySmRegular, color: colors.neutral400 },
  descriptionActive: { color: colors.neutral500 },
  check: {
    position: 'absolute',
    right: 12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: { width: 13, height: 13 },
}));
