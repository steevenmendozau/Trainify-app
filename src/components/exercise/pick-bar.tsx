// Barra fija del banco en modo selección (editor de rutinas, RF-08): "Cancelar" y "Agregar (N)".
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { spacing } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

export const PICK_BAR_HEIGHT = 56 + 12 + 16;

type Props = {
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
};

export function PickBar({ count, onCancel, onConfirm }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + 16 }]}>
      <Button title={t.common.cancel} variant="ghost" onPress={onCancel} style={styles.cancel} />
      <Button
        title={count > 0 ? t.exercises.addCount(count) : t.exercises.add}
        disabled={count === 0}
        onPress={onConfirm}
        accessibilityLabel={t.exercises.addToRoutineLabel(count)}
        style={styles.confirm}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.screenX,
    paddingTop: 12,
    backgroundColor: colors.neutral900,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  // ui/button ocupa el 100 % por defecto
  cancel: { flex: 1, width: 'auto' },
  confirm: { flex: 2, width: 'auto' },
}));
