// Fila de serie en la sesión (Figma 102:2040): número, peso, repeticiones y botón de completar.
// SetRowHeader usa las mismas columnas que la fila, así los títulos quedan sobre cada control.
// El número y el check se alinean con la línea de botones, no con el centro de la fila: si hay
// una línea "ant." debajo de los controles, centrar en la fila los dejaba desfasados.
// Deslizar a la izquierda una serie pendiente muestra "Eliminar" (solo pendientes: una serie
// completada ya está registrada y primero hay que desmarcarla).
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import type { PlannedSet } from '@/services/session.service';
import { radii, typography } from '@/theme/tokens';

import { Stepper } from './stepper';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  set: PlannedSet;
  /** Posición visible (1, 2, 3…). No es set.setNumber: al borrar una serie los números no se corren */
  position: number;
  busy?: boolean;
  onChange: (patch: Partial<PlannedSet>) => void;
  onToggleDone: () => void;
  /** Alguna serie del ejercicio tiene valores de la sesión anterior: se reserva la línea "ant." */
  showPrevious: boolean;
  /** Sin onDelete la fila no se puede deslizar (p. ej. si es la única serie del ejercicio) */
  onDelete?: () => void;
};

// Incrementos habituales en gimnasio
const WEIGHT_STEP = 2.5;
const INDEX_WIDTH = 22;
const GAP = 10;
const PADDING_X = 14;
const CHECK_SIZE = 30;
const DELETE_WIDTH = 88;

export function SetRowHeader({ set, weight, reps }: { set: string; weight: string; reps: string }) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      {/* "SERIE" es más ancho que la columna del número: sobresale centrado sin mover las demás */}
      <View style={styles.headerIndex}>
        <Text style={[styles.headerLabel, styles.headerIndexLabel]}>{set}</Text>
      </View>
      <Text style={[styles.headerLabel, styles.headerStepper]}>{weight}</Text>
      <Text style={[styles.headerLabel, styles.headerStepper]}>{reps}</Text>
      <View style={styles.headerCheck} />
    </View>
  );
}

export function SetRow({ set, position, busy, onChange, onToggleDone, showPrevious, onDelete }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const isTimed = set.reps === null && set.durationSec !== null;
  const canDelete = !!onDelete && !set.done && !busy;
  // undefined oculta la línea "ant."; null la deja en blanco para que las dos columnas midan igual
  const previousLine = (text: string | null) => (showPrevious ? text : undefined);

  return (
    <ReanimatedSwipeable
      enabled={canDelete}
      friction={2}
      rightThreshold={DELETE_WIDTH / 2}
      overshootRight={false}
      renderRightActions={(_progress, _translation, swipeable) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.session.deleteSetLabel(position)}
          onPress={() => {
            swipeable.close();
            onDelete?.();
          }}
          style={({ pressed }) => [styles.delete, pressed && styles.pressed]}>
          <Text style={styles.deleteText}>{t.session.deleteSet}</Text>
        </Pressable>
      )}>
      <View
        style={[styles.row, set.done && styles.rowDone]}
        // Lectores de pantalla: el gesto no es accesible, se ofrece como acción de la fila
        accessibilityActions={canDelete ? [{ name: 'delete', label: t.session.deleteSet }] : undefined}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'delete' && onDelete?.()}>
        <Text style={styles.index}>{position}</Text>

        <Stepper
          label={t.session.weightLabel}
          unit="kg"
          step={WEIGHT_STEP}
          value={set.weightKg}
          disabled={set.done}
          previous={previousLine(
            set.previous?.weightKg != null ? t.session.previous(`${set.previous.weightKg}kg`) : null,
          )}
          onChange={(weightKg) => onChange({ weightKg })}
        />

        <Stepper
          label={isTimed ? t.session.secondsLabel : t.session.repsLabel}
          unit={isTimed ? 's' : 'reps'}
          step={isTimed ? 5 : 1}
          min={1}
          value={isTimed ? set.durationSec : set.reps}
          disabled={set.done}
          previous={previousLine(set.previous?.reps != null ? t.session.previous(String(set.previous.reps)) : null)}
          onChange={(v) => onChange(isTimed ? { durationSec: v } : { reps: v })}
        />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: set.done, busy }}
          accessibilityLabel={t.session.setLabel(position, set.done)}
          disabled={busy}
          onPress={onToggleDone}
          style={({ pressed }) => [styles.check, set.done && styles.checkDone, pressed && styles.pressed]}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.neutral50} />
          ) : (
            <Image
              source={require('@/assets/figma/icon-check-sm.svg')}
              style={styles.checkIcon}
              tintColor={set.done ? colors.onPrimary : colors.neutral50}
            />
          )}
        </Pressable>
      </View>
    </ReanimatedSwipeable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    backgroundColor: colors.neutral800,
    borderRadius: radii.sm,
    paddingHorizontal: PADDING_X,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: GAP,
  },
  header: { flexDirection: 'row', gap: GAP, paddingHorizontal: PADDING_X },
  headerLabel: {
    ...typography.bodySmMedium,
    fontSize: 12,
    letterSpacing: 0.24,
    color: colors.neutral500,
    textAlign: 'center',
  },
  headerIndex: { width: INDEX_WIDTH, alignItems: 'center' },
  headerIndexLabel: { width: 60 },
  headerStepper: { flex: 1 },
  headerCheck: { width: CHECK_SIZE },
  rowDone: { opacity: 0.72 },
  index: {
    ...typography.bodySmRegular,
    fontFamily: 'Inter_700Bold',
    width: INDEX_WIDTH,
    lineHeight: CHECK_SIZE,
    textAlign: 'center',
    color: colors.neutral400,
  },
  check: {
    width: CHECK_SIZE,
    height: CHECK_SIZE,
    borderRadius: radii.sm,
    backgroundColor: colors.borderGhost,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.primary500 },
  checkIcon: { width: 12, height: 12 },
  pressed: { opacity: 0.7 },
  delete: {
    width: DELETE_WIDTH,
    marginLeft: 8,
    borderRadius: radii.sm,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    ...typography.bodySmMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.onPrimary,
  },
}));
