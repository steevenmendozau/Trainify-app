// "¿No tienes cuenta? Crear cuenta" / "¿Ya tienes cuenta? Iniciar sesión"
import { Link, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme/tokens';

export function AuthSwitchLink({ question, action, href }: { question: string; action: string; href: Href }) {
  return (
    <View style={styles.row}>
      <Text style={styles.question}>{question}</Text>
      <Link href={href} replace>
        <Text style={styles.action}>{action}</Text>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  question: { ...typography.bodyMdRegular, color: colors.neutral500 },
  action: { ...typography.bodyMdBold, color: colors.primary300 },
});
