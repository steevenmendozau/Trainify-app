// Controles comunes de un bloque del editor (RF-08, RF-09): asa de arrastre ⠿ a la izquierda y
// ↑ ↓ ✕ a la derecha. Cada uno es un Pressable independiente: nunca van dentro de otro botón.
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';


/** Asa ⠿: el arrastre empieza al tocarla (la fila con campos nunca arrastra). Sin onDrag, se oculta. */
export function DragHandle({ onDrag, label }: { onDrag?: () => void; label: string }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  if (!onDrag) return <View style={styles.handleSpacer} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.editor.drag(label)}
      accessibilityHint={t.editor.dragHint}
      onPressIn={onDrag}
      hitSlop={10}
      style={styles.handle}>
      <Image source={require('@/assets/figma/icon-drag.svg')} style={styles.handleIcon} tintColor={colors.neutral500} />
    </Pressable>
  );
}

type ActionsProps = {
  label: string;
  /** undefined = ya está arriba / abajo del todo */
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove: () => void;
};

export function BlockActions({ label, onMoveUp, onMoveDown, onRemove }: ActionsProps) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View style={styles.actions}>
      <View style={styles.moves}>
        <IconButton
          icon={require('@/assets/figma/icon-chevron.svg')}
          label={t.editor.moveUp(label)}
          onPress={onMoveUp}
          iconStyle={styles.up}
          small
        />
        <IconButton
          icon={require('@/assets/figma/icon-chevron.svg')}
          label={t.editor.moveDown(label)}
          onPress={onMoveDown}
          iconStyle={styles.down}
          small
        />
      </View>
      <IconButton icon={require('@/assets/figma/icon-close.svg')} label={t.editor.removeLabel(label)} onPress={onRemove} />
    </View>
  );
}

function IconButton({
  icon,
  label,
  onPress,
  iconStyle,
  small = false,
}: {
  icon: number;
  label: string;
  onPress?: () => void;
  iconStyle?: object;
  small?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [small ? styles.smallButton : styles.button, pressed && styles.pressed, !onPress && styles.disabled]}>
      <Image source={icon} style={[small ? styles.smallIcon : styles.icon, iconStyle]} tintColor={colors.neutral100} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  handle: { width: 18, height: 32, alignItems: 'center', justifyContent: 'center' },
  handleSpacer: { width: 0 },
  handleIcon: { width: 10, height: 16 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  moves: { gap: 4 },
  button: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallButton: {
    width: 26,
    height: 20,
    borderRadius: 6,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.3 },
  icon: { width: 14, height: 14 },
  smallIcon: { width: 12, height: 12 },
  // icon-chevron apunta a la izquierda: se gira para ↑ y ↓
  up: { transform: [{ rotate: '90deg' }] },
  down: { transform: [{ rotate: '-90deg' }] },
}));
