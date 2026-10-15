// "¿No tienes cuenta? Crear cuenta" / "¿Ya tienes cuenta? Iniciar sesión"
import { Link, type Href } from 'expo-router';
import { Text, View } from 'react-native';

import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

export function AuthSwitchLink({ question, action, href }: { question: string; action: string; href: Href }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.question}>{question}</Text>
      <Link href={href} replace>
        <Text style={styles.action}>{action}</Text>
      </Link>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  question: { ...typography.bodyMdRegular, color: colors.neutral500 },
  action: { ...typography.bodyMdBold, color: colors.primary300 },
}));
