// Placeholder temporal del Home (Figma 210:255) — se reemplaza en el siguiente paso.
// Sirve para verificar el flujo completo: registro → onboarding → sesión persistente → cerrar sesión.
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';
import { GOAL_OPTIONS } from '@/services/profile.service';
import { colors, spacing, typography } from '@/theme/tokens';

export default function HomeScreen() {
  const { profile } = useAuth();
  const goals = GOAL_OPTIONS.filter((g) => profile?.goals.includes(g.value)).map((g) => g.label);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.content}>
        <Text style={styles.title}>Hola, {profile?.display_name ?? profile?.username}</Text>
        <Text style={styles.body}>Tus objetivos: {goals.join(' · ') || '—'}</Text>
        <Text style={styles.body}>El Home del diseño se implementa en el siguiente paso.</Text>
      </View>
      <Button title="Cerrar sesión" variant="ghost" onPress={() => authService.signOut()} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.neutral900, padding: spacing.screenX },
  content: { flex: 1, gap: 12, justifyContent: 'center' },
  title: { ...typography.titleXL, color: colors.neutral100 },
  body: { ...typography.bodyMdRegular, color: colors.neutral400 },
});
