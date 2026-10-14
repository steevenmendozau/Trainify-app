// Barra de búsqueda del banco de ejercicios (RF-05): TextField del sistema con lupa.
import type { TextInputProps } from 'react-native';

import { TextField } from '@/components/ui/text-field';

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchBar({ value, onChangeText, placeholder = 'Buscar ejercicio', ...rest }: Props) {
  return (
    <TextField
      icon={require('@/assets/figma/icon-search.svg')}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      accessibilityLabel={placeholder}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      clearButtonMode="while-editing"
      {...rest}
    />
  );
}
