// Estado vacío de "Tus Rutinas": mismo tamaño que RoutineCard, invita a crear la primera playlist.
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { radii, typography } from '@/theme/tokens';

import { ROUTINE_CARD_WIDTH } from './routine-card';
import { makeStyles } from '@/theme';

export function EmptyRoutineCard({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Crear tu primera rutina"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.plus}>
        <Image source={require('@/assets/figma/tab-plus.svg')} style={styles.plusIcon} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.overline}>EMPIEZA AQUÍ</Text>
        <Text style={styles.title}>Crea tu primera rutina</Text>
        <Text style={styles.body}>Arma tu playlist de ejercicios o duplica una de la comunidad.</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    width: ROUTINE_CARD_WIDTH,
    height: 218,
    borderRadius: radii.sm,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderStyle: 'dashed',
    padding: 16,
    justifyContent: 'space-between',
  },
  pressed: { opacity: 0.85 },
  plus: {
    width: 50,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusIcon: { width: 24, height: 24 },
  texts: { gap: 4 },
  overline: { ...typography.overline, color: colors.neutral400 },
  title: { ...typography.cardTitleMd, color: colors.neutral50 },
  body: { ...typography.bodySmRegular, color: colors.neutral400 },
}));
