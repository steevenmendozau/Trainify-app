// Tarjeta de "Comparte tu logro" (Figma 210:760). Es la imagen que se comparte, así que sus colores
// son fijos y no siguen el tema de la app.
//   bold    → degradado rojo, cifra grande en blanco y gráfica (el diseño de Figma)
//   minimal → fondo Neutral/800, cifra en Primary/500
//   data    → degradado rojo con duración, series y volumen de la sesión
// Sin récord en la sesión, bold y minimal muestran los minutos entrenados en vez del peso.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import type { Achievement } from '@/services/session.service';
import { fontFamilies } from '@/theme/tokens';
import { useI18n } from '@/i18n';

export type CardVariant = 'bold' | 'minimal' | 'data';

type Props = {
  achievement: Achievement;
  variant: CardVariant;
  username: string;
  photoUrl: string | null;
  dateLabel: string;
};

const WHITE = '#FFFFFF';
const RED = '#FF144E';
// Figma 210:760: linear-gradient(100.97deg, #FF144E 0.45 %, #250009 106.57 %)
const GRADIENT = [RED, '#250009'] as const;
const CHART_W = 300;
const CHART_H = 56;

export const AchievementCard = forwardRef<ComponentRef<typeof View>, Props>(function AchievementCard(
  { achievement, variant, username, photoUrl, dateLabel },
  ref,
) {
  const { t } = useI18n();
  const s = t.session.shareCard;
  const { record } = achievement;
  const accent = variant === 'minimal' ? RED : WHITE;

  const body =
    variant === 'data' ? (
      <View style={styles.dataBlock}>
        <View style={styles.statsRow}>
          <Stat value={`${achievement.minutes}`} unit="min" label={t.session.summary.duration} />
          <Stat value={String(achievement.sets)} label={t.session.summary.sets} />
          <Stat value={achievement.volume} label={t.session.summary.volume} />
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {achievement.playlistName}
        </Text>
        {record && (
          <Text style={styles.detail} numberOfLines={1}>
            {s.newRecord}: {record.exercise} · {record.weightKg} kg
          </Text>
        )}
      </View>
    ) : (
      <>
        <View style={styles.valueBlock}>
          <Text style={[styles.value, { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>
            {record ? `${record.weightKg} kg` : `${achievement.minutes} min`}
          </Text>
          <View style={styles.texts}>
            <Text style={styles.name} numberOfLines={2}>
              {record ? record.exercise : achievement.playlistName}
            </Text>
            <Text style={styles.detail}>
              {record
                ? record.deltaKg > 0 && record.deltaKg !== record.weightKg
                  ? s.vsPrevious(record.deltaKg)
                  : s.firstMark
                : s.sessionStats(achievement.sets, achievement.volume)}
            </Text>
          </View>
        </View>
        {achievement.chart.length >= 2 && <Sparkline points={achievement.chart} color={accent} />}
      </>
    );

  const content = (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Image source={require('@/assets/figma/share-brand-bolt.svg')} style={styles.brandIcon} />
          <Text style={styles.brandText}>Trainify</Text>
        </View>
        <Text style={styles.date}>{dateLabel}</Text>
      </View>

      {body}

      <View style={styles.user}>
        {photoUrl ? (
          <Image source={{ uri: photoUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Text style={styles.avatarInitial}>{username.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <Text style={styles.username}>@{username}</Text>
      </View>
    </View>
  );

  // collapsable={false}: en Android la vista tiene que existir de verdad para poder capturarla
  return variant === 'minimal' ? (
    <View ref={ref} collapsable={false} style={[styles.card, styles.minimal]}>
      {content}
    </View>
  ) : (
    <View ref={ref} collapsable={false} style={styles.card}>
      <LinearGradient
        colors={GRADIENT}
        start={{ x: 0, y: 0.4 }}
        end={{ x: 1, y: 0.6 }}
        style={StyleSheet.absoluteFill}
      />
      {content}
    </View>
  );
});

function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit && <Text style={styles.statUnit}> {unit}</Text>}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

// Línea de progreso del ejercicio del récord; el último punto es la marca de hoy
function Sparkline({ points, color }: { points: number[]; color: string }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const pad = 4;
  const coords = points.map((v, i) => {
    const x = pad + (i / (points.length - 1)) * (CHART_W - pad * 2);
    const y = max === min ? CHART_H / 2 : pad + (1 - (v - min) / (max - min)) * (CHART_H - pad * 2);
    return [x, y] as const;
  });
  const last = coords[coords.length - 1]!;
  return (
    <View style={styles.chart}>
      <Svg width="100%" height={CHART_H} viewBox={`0 0 ${CHART_W} ${CHART_H}`}>
        <Polyline
          points={coords.map(([x, y]) => `${x},${y}`).join(' ')}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <Circle cx={last[0]} cy={last[1]} r={4} fill={color} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, overflow: 'hidden', paddingTop: 4 },
  minimal: { backgroundColor: '#1A1A1A' },
  container: { padding: 24, gap: 22 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  brandIcon: { width: 18, height: 18 },
  brandText: {
    fontFamily: fontFamilies.clashSemibold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.16,
    color: WHITE,
  },
  date: { fontFamily: fontFamilies.interMedium, fontSize: 13, lineHeight: 16, color: '#FAFAFA', opacity: 0.9 },
  valueBlock: { gap: 6 },
  value: {
    fontFamily: fontFamilies.clashSemibold,
    fontSize: 49,
    letterSpacing: -0.49,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 20,
  },
  texts: { gap: 4 },
  name: { fontFamily: fontFamilies.interBold, fontSize: 18, lineHeight: 22, letterSpacing: -0.18, color: '#FAFAFA' },
  detail: {
    fontFamily: fontFamilies.interMedium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.14,
    color: 'rgba(255,255,255,0.85)',
  },
  chart: { paddingTop: 20, opacity: 0.9 },
  dataBlock: { gap: 14 },
  statsRow: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, gap: 2 },
  statValue: { fontFamily: fontFamilies.clashSemibold, fontSize: 30, letterSpacing: -0.3, color: WHITE },
  statUnit: { fontFamily: fontFamilies.interMedium, fontSize: 14, color: 'rgba(255,255,255,0.85)' },
  statLabel: { fontFamily: fontFamilies.interMedium, fontSize: 13, color: 'rgba(255,255,255,0.75)' },
  user: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 24, height: 24, borderRadius: 12 },
  avatarFallback: { backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontFamily: fontFamilies.interBold, fontSize: 12, color: WHITE },
  username: {
    fontFamily: fontFamilies.interMedium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.14,
    color: '#FAFAFA',
  },
});
