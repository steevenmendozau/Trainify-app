// Imagen que se desvanece hacia abajo (Figma: "Mask group" con degradado de opacidad 100 % → 0 %).
// Nativo: MaskedView + LinearGradient. La versión web está en fade-image.web.tsx.
import MaskedView from '@react-native-masked-view/masked-view';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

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
