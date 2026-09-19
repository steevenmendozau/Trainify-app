// Avatar circular: foto del perfil o iniciales sobre Neutral/800.
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { initials } from '@/lib/labels';
import { colors, fontFamilies } from '@/theme/tokens';

export function Avatar({ name, photoUrl, size }: { name: string; photoUrl?: string | null; size: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (photoUrl) return <Image source={{ uri: photoUrl }} style={shape} contentFit="cover" accessibilityLabel={name} />;
  return (
    <View style={[styles.fallback, shape]} accessibilityLabel={name}>
      <Text style={[styles.text, { fontSize: size * 0.4 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSocial,
  },
  text: { fontFamily: fontFamilies.clashSemibold, color: colors.neutral100 },
});
