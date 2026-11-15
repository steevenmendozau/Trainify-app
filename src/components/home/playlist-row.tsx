// Fila de lista (Figma 210:298 "De quien sigues"): miniatura 56 px, título, duración, autor y botón play.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PublicProfile } from '@/repositories/playlist.repository';
import type { PlaylistCardData } from '@/services/home.service';
import { radii, spacing, typography } from '@/theme/tokens';

import { OwnerTag } from './owner-tag';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

type Props = { playlist: PlaylistCardData; owner?: PublicProfile; onPress?: () => void; onPlay?: () => void };

export function PlaylistRow({ playlist, owner, onPress, onPlay }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const cover = playlist.cover_thumb_url ?? playlist.cover_url;
  // Dos botones hermanos (abrir / reproducir): un botón no puede contener otro
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playlist.name ?? t.common.playlist}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
        <View style={styles.thumb}>
          {cover && <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" />}
        </View>
        <View style={styles.texts}>
          <View>
            <Text style={styles.title} numberOfLines={1}>
              {playlist.name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {playlist.est_minutes} min · {t.common.exercises(playlist.exercise_count ?? 0)}
            </Text>
          </View>
          <OwnerTag owner={owner} />
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.home.play(playlist.name ?? t.common.playlist)}
        onPress={onPlay}
        hitSlop={8}
        style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
        <Image source={require('@/assets/figma/icon-play.svg')} style={styles.playIcon} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: spacing.screenX },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  pressed: { opacity: 0.8 },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radii.xs,
    overflow: 'hidden',
    backgroundColor: '#FAFAFA',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  texts: { flex: 1, gap: 6 },
  title: { ...typography.cardTitleSm, color: colors.neutral50 },
  meta: { ...typography.meta, color: colors.neutral500 },
  play: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { width: 16, height: 16 },
}));
