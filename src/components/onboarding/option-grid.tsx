// Grilla de 2 columnas o lista de 1 columna con OptionCard (Figma: columnas de 163 px, separación 12).
import { StyleSheet, View } from 'react-native';

import { OptionCard } from '@/components/ui/option-card';

type Option<T> = { value: T; label: string; description?: string };

type Props<T> = {
  options: readonly Option<T>[];
  isSelected: (value: T) => boolean;
  onToggle: (value: T) => void;
  multiple?: boolean;
  columns?: 1 | 2;
};

export function OptionGrid<T extends string | number>({ options, isSelected, onToggle, multiple = true, columns = 2 }: Props<T>) {
  return (
    <View style={[styles.grid, columns === 1 && styles.list]} accessibilityRole={multiple ? 'list' : 'radiogroup'}>
      {options.map((o) => (
        <OptionCard
          key={String(o.value)}
          label={o.label}
          description={o.description}
          selected={isSelected(o.value)}
          onPress={() => onToggle(o.value)}
          role={multiple ? 'checkbox' : 'radio'}
          style={columns === 2 ? styles.half : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  // nowrap: en web, una columna con wrap ajusta cada tarjeta al ancho de su texto en vez de estirarla
  list: { flexDirection: 'column', flexWrap: 'nowrap' },
  half: { width: '48.5%' },
});
