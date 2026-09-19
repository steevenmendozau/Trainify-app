// Autor de una playlist: avatar de 16 px + "@usuario" (Figma 210:371).
import { StyleSheet, Text, View } from 'react-native';

import type { PublicProfile } from '@/repositories/playlist.repository';
import { colors, typography } from '@/theme/tokens';

import { Avatar } from './avatar';

export function OwnerTag({ owner }: { owner?: PublicProfile }) {
  if (!owner) return null;
  return (
    <View style={styles.row}>
      <Avatar name={owner.display_name || owner.username} photoUrl={owner.photo_url} size={16} />
      <Text style={styles.handle} numberOfLines={1}>
        @{owner.username}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  handle: { ...typography.meta, color: colors.neutral500, flexShrink: 1 },
});
