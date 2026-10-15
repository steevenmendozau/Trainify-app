// Métrica del perfil: valor grande con su unidad y etiqueta debajo (peso, altura, días…).
import { Text, View } from 'react-native';

import { fontFamilies, radii, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

export function MetricTile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}>
      <Text style={styles.value} numberOfLines={1}>
        {value}
        {!!unit && <Text style={styles.unit}> {unit}</Text>}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  tile: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 4,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  value: { fontFamily: fontFamilies.geistSemiBold, fontSize: 20, color: colors.neutral50 },
  unit: { fontFamily: fontFamilies.geistRegular, fontSize: 13, color: colors.neutral400 },
  label: { ...typography.meta, fontSize: 12, color: colors.neutral500 },
}));
