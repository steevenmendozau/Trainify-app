// Gráfica de línea de "Tu progreso" (Figma 96:1339): línea Primary/500 con relleno degradado
// hacia abajo y un punto en la última sesión. Mide su ancho con onLayout.
import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '@/theme';
import { useI18n } from '@/i18n';


const HEIGHT = 96;
const PAD = 5; // deja sitio al punto final

export function ProgressChart({ values }: { values: number[] }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => ({
    x: PAD + (i / (values.length - 1)) * (width - PAD * 2),
    // Si todos los valores son iguales la línea queda a media altura
    y: max === min ? HEIGHT / 2 : PAD + (1 - (v - min) / range) * (HEIGHT - PAD * 2),
  }));
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const last = points[points.length - 1]!;
  const area = `${line} L${last.x.toFixed(1)},${HEIGHT} L${points[0]!.x.toFixed(1)},${HEIGHT} Z`;

  return (
    <View onLayout={onLayout} style={{ height: HEIGHT }} accessible accessibilityLabel={t.exercises.progressFromTo(values[0]!, values[values.length - 1]!)}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primary500} stopOpacity={0.35} />
              <Stop offset="1" stopColor={colors.primary500} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={area} fill="url(#progressFill)" />
          <Path d={line} stroke={colors.primary500} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={last.x} cy={last.y} r={4} fill={colors.primary500} />
        </Svg>
      )}
    </View>
  );
}
