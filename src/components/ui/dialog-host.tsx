// Diálogo de avisos y confirmaciones en web. notify() y confirm() de '@/lib/notify' lo usan;
// en iOS/Android se sigue usando Alert nativo, así que aquí no se pinta nada.
// Si llegan varios avisos seguidos se muestran de a uno, en orden.
import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, Text, View } from 'react-native';

import { registerWebDialog, type WebDialogRequest } from '@/lib/notify';
import { makeStyles, typography } from '@/theme';
import { radii } from '@/theme/tokens';
import { useI18n } from '@/i18n';

export function DialogHost() {
  const { t } = useI18n();
  const styles = useStyles();
  const [queue, setQueue] = useState<WebDialogRequest[]>([]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    registerWebDialog((request) => setQueue((q) => [...q, request]));
    return () => registerWebDialog(null);
  }, []);

  const current = queue[0];
  const close = (confirmed: boolean) => {
    current?.resolve(confirmed);
    setQueue((q) => q.slice(1));
  };

  if (!current) return null;
  const isConfirm = current.kind === 'confirm';

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => close(false)}>
      <Pressable style={styles.backdrop} onPress={() => close(false)} accessibilityLabel={t.common.close}>
        {/* El Pressable interno evita que tocar dentro de la tarjeta la cierre */}
        <Pressable style={styles.card} onPress={() => {}} accessibilityRole="alert">
          <Text style={styles.title}>{current.title}</Text>
          {!!current.message && <Text style={styles.message}>{current.message}</Text>}
          <View style={styles.actions}>
            {isConfirm && (
              <Pressable
                accessibilityRole="button"
                onPress={() => close(false)}
                style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
                <Text style={styles.secondaryText}>{current.cancelText}</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => close(true)}
              style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>{current.confirmText}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: radii.lg,
    padding: 20,
    gap: 8,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  title: { ...typography.cardTitleMd, color: colors.neutral100 },
  message: { ...typography.bodyMdRegular, color: colors.neutral400 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: { flex: 1, height: 44, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primary500 },
  secondary: { borderWidth: 1, borderColor: colors.borderGhost },
  pressed: { opacity: 0.85 },
  primaryText: { ...typography.bodyMdBold, color: colors.onPrimary },
  secondaryText: { ...typography.bodyMdBold, color: colors.neutral100 },
}));
