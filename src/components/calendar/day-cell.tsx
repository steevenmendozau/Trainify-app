// Día del calendario (mensual y semanal). Debajo del número, un indicador:
//   punto rojo relleno → entrenado ese día (RF-16)
//   punto con borde    → hay una rutina agendada pendiente
import { Pressable, Text, View } from 'react-native';

import { fontFamilies } from '@/theme/tokens';
import { makeStyles } from '@/theme';

export type DayMark = 'done' | 'pending' | null;

type Props = {
  day: number;
  label: string;
  selected: boolean;
  today: boolean;
  /** Día de otro mes en la vista mensual */
  muted?: boolean;
  mark: DayMark;
  onPress: () => void;
};

export function DayCell({ day, label, selected, today, muted, mark, onPress }: Props) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.cell}>
      <View style={[styles.circle, today && styles.today, selected && styles.selected]}>
        <Text style={[styles.number, muted && styles.muted, selected && styles.numberSelected]}>{day}</Text>
      </View>
      <View style={[styles.dot, mark === 'done' && styles.done, mark === 'pending' && styles.pending]} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  cell: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 4 },
  circle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1, borderColor: colors.primary500 },
  selected: { backgroundColor: colors.primary500, borderColor: colors.primary500 },
  number: { fontFamily: fontFamilies.geistSemiBold, fontSize: 15, color: colors.neutral100 },
  muted: { color: colors.neutral500, opacity: 0.6 },
  numberSelected: { color: colors.onPrimary },
  dot: { width: 6, height: 6, borderRadius: 3 },
  done: { backgroundColor: colors.primary500 },
  pending: { borderWidth: 1.5, borderColor: colors.neutral400 },
}));
