// Foto del perfil con el botón "Cambiar foto" debajo. Muestra la foto elegida aunque aún no se guarde.
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Avatar } from '@/components/home/avatar';
import { typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = { name: string; photoUrl: string | null; loading?: boolean; error?: string; onPick: () => void };

export function AvatarPicker({ name, photoUrl, loading, error, onPick }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.profile.changePhotoLabel} onPress={onPick} disabled={loading}>
        <Avatar name={name} photoUrl={photoUrl} size={96} />
        {loading && (
          <View style={styles.overlay}>
            <ActivityIndicator color={colors.onMedia} />
          </View>
        )}
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onPick} disabled={loading} hitSlop={8}>
        <Text style={styles.link}>{photoUrl ? t.profile.changePhoto : t.profile.addPhoto}</Text>
      </Pressable>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { alignItems: 'center', gap: 10 },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: 'rgba(5,5,5,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: { ...typography.bodyMdMedium, color: colors.primary300 },
  error: { ...typography.bodySmMedium, color: colors.primary300 },
}));
