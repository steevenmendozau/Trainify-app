// Barra de búsqueda del banco de ejercicios (RF-05): TextField del sistema con lupa.
import type { TextInputProps } from 'react-native';

import { TextField } from '@/components/ui/text-field';
import { useI18n } from '@/i18n';

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchBar({ value, onChangeText, placeholder, ...rest }: Props) {
  const { t } = useI18n();
  return (
    <TextField
      icon={require('@/assets/figma/icon-search.svg')}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder ?? t.exercises.search}
      accessibilityLabel={placeholder ?? t.exercises.search}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      clearButtonMode="while-editing"
      {...rest}
    />
  );
}
