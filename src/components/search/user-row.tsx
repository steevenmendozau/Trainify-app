// Fila de usuario en el buscador: avatar de 48 px, nombre, @usuario y cuántas rutinas publicó.
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { Avatar } from '@/components/home/avatar';
import type { UserSearchResult } from '@/repositories/playlist.repository';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

export function UserRow({ user, onPress }: { user: UserSearchResult; onPress: () => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const name = user.display_name || user.username;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, @${user.username}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Avatar name={name} photoUrl={user.photo_url} size={48} />
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          @{user.username} · {t.search.routines(user.public_playlists)}
        </Text>
      </View>
      <Image
        source={require('@/assets/figma/icon-chevron.svg')}
        style={styles.chevron}
        tintColor={colors.neutral500}
      />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.screenX },
  pressed: { opacity: 0.8 },
  texts: { flex: 1, gap: 4 },
  name: { ...typography.bodyMdBold, color: colors.neutral50 },
  meta: { ...typography.meta, color: colors.neutral400 },
  // El chevron del botón atrás apunta a la izquierda: se gira
  chevron: { width: 16, height: 16, transform: [{ rotate: '180deg' }] },
}));
