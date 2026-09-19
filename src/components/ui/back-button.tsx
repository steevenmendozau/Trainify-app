// Botón "atrás" circular de 32 px (Figma: Group 23086).
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

export function BackButton({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver"
      hitSlop={8}
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/welcome')))}>
      <Image source={require('@/assets/figma/back-button.svg')} style={styles.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: { width: 32, height: 32 },
});
