// Tarjeta de playlist del Home.
//   variant="square" → categoría (Figma 210:364): 160 de ancho, imagen 160×115
//   variant="wide"   → "Exclusivo para ti" (Figma 210:498): 227 de ancho, imagen 227×109
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { muscleList } from '@/lib/labels';
import type { PublicProfile } from '@/repositories/playlist.repository';
import type { PlaylistCardData } from '@/services/home.service';
import { radii, typography } from '@/theme/tokens';

import { OwnerTag } from './owner-tag';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

const SIZES = {
  square: { width: 160, imageHeight: 115, title: typography.cardTitleLg },
  wide: { width: 227, imageHeight: 109, title: typography.cardTitleMd },
} as const;

type Props = {
  playlist: PlaylistCardData;
  owner?: PublicProfile;
  variant?: keyof typeof SIZES;
  /** Por qué se recomienda (solo en "Exclusivo para ti") */
  reason?: string;
  onPress?: () => void;
};

export function PlaylistCard({ playlist, owner, variant = 'square', reason, onPress }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const size = SIZES[variant];
  const cover = variant === 'wide' ? playlist.cover_url : (playlist.cover_thumb_url ?? playlist.cover_url);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[playlist.name ?? t.common.playlist, reason].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [{ width: size.width }, styles.card, pressed && styles.pressed]}>
      <View style={[styles.image, { height: size.imageHeight }]}>
        {cover && <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
      </View>
      <View style={styles.texts}>
        <View style={styles.titleBlock}>
          <Text style={[size.title, styles.title]} numberOfLines={1}>
            {playlist.name}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {muscleList(playlist.muscle_groups) || t.common.exercises(playlist.exercise_count ?? 0)}
          </Text>
        </View>
        {!!reason && (
          <Text style={styles.reason} numberOfLines={2}>
            {reason}
          </Text>
        )}
        <OwnerTag owner={owner} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { gap: 20 },
  pressed: { opacity: 0.85 },
  image: { width: '100%', borderRadius: radii.xs, overflow: 'hidden', backgroundColor: '#FAFAFA' },
  texts: { gap: 8 },
  titleBlock: { gap: 2 },
  title: { color: colors.neutral50 },
  subtitle: { ...typography.cardSubtitle, color: colors.neutral500 },
  reason: { ...typography.bodySmMedium, color: colors.primary300 },
}));
