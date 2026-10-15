// Encabezado de sección del Home: título Clash 22 + acción "Ver todo" a la derecha (Figma 210:358).
import { Pressable, Text, View } from 'react-native';

import { spacing, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {!!action && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <Text style={styles.action}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenX,
  },
  title: { ...typography.sectionTitle, color: colors.neutral50 },
  action: { ...typography.sectionAction, color: colors.neutral500 },
}));
