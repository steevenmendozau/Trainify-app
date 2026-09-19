// Versión web de FadeImage: MaskedView no existe en web, se usa una máscara CSS equivalente.
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { FadeImageProps } from './fade-image';

const mask = 'linear-gradient(to bottom, #000, transparent)';

export function FadeImage({ source, style }: FadeImageProps) {
  return (
    <View style={style}>
      {/* react-native-web pasa maskImage tal cual al DOM */}
      <View style={[StyleSheet.absoluteFill, { maskImage: mask, WebkitMaskImage: mask } as object]}>
        <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" />
      </View>
    </View>
  );
}
