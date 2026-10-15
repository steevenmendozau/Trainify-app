// Título del periodo con flechas ‹ › para ir al mes o la semana anterior / siguiente.
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

type Props = { title: string; onPrev: () => void; onNext: () => void; prevLabel: string; nextLabel: string };

export function PeriodNav({ title, onPrev, onNext, prevLabel, nextLabel }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const arrow = (flip: boolean, label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}>
      <Image
        source={require('@/assets/figma/icon-chevron.svg')}
        style={[styles.icon, flip && styles.flip]}
        tintColor={colors.neutral50}
      />
    </Pressable>
  );
  return (
    <View style={styles.row}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.arrows}>
        {arrow(false, prevLabel, onPrev)}
        {arrow(true, nextLabel, onNext)}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.cardTitleMd, color: colors.neutral50 },
  arrows: { flexDirection: 'row', gap: 8 },
  arrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  icon: { width: 18, height: 18 },
  flip: { transform: [{ rotate: '180deg' }] },
}));
