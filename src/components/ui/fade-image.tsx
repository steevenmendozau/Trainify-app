// Imagen que se desvanece hacia abajo (Figma: "Mask group" con degradado de opacidad 100 % → 0 %).
// Nativo: MaskedView + LinearGradient. La versión web está en fade-image.web.tsx.
import MaskedViewBase from '@react-native-masked-view/masked-view';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentType, ReactElement } from 'react';
import { StyleSheet, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

// Los tipos de masked-view 0.3.2 declaran una clase que React 19.3 (SDK 58) ya no acepta como
// componente JSX; en ejecución funciona igual, solo se ajusta el tipo
const MaskedView = MaskedViewBase as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>;

export type FadeImageProps = { source: ImageSource | number; style?: StyleProp<ViewStyle> };

export function FadeImage({ source, style }: FadeImageProps) {
  return (
    <MaskedView
      style={style}
      maskElement={<LinearGradient colors={['#000', 'transparent']} style={StyleSheet.absoluteFill} />}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" />
    </MaskedView>
  );
}
