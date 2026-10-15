// Pantalla provisional para secciones que aún no se implementan.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { spacing, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

export function ComingSoon({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.body}>{description}</Text>
        {children}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  content: { flex: 1, justifyContent: 'center', gap: 12, padding: spacing.screenX, paddingBottom: 120 },
  title: { ...typography.titleXL, color: colors.neutral100 },
  body: { ...typography.bodyMdRegular, color: colors.neutral400 },
}));
