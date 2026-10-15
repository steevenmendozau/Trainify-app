// Estado vacío de cada pestaña de la Biblioteca: ícono, mensaje y un atajo para crear o explorar.
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

type Props = {
  icon: number;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
};

export function LibraryEmpty({ icon, title, body, action, onAction }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={styles.badge}>
        <Image source={icon} style={styles.icon} tintColor={colors.primary500} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
      <Button title={action} onPress={onAction} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: {
    marginHorizontal: spacing.screenX,
    marginTop: 32,
    padding: 24,
    gap: 20,
    alignItems: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderStyle: 'dashed',
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 24, height: 24 },
  texts: { gap: 6, alignItems: 'center' },
  title: { ...typography.cardTitleMd, color: colors.neutral50, textAlign: 'center' },
  body: { ...typography.bodyMdRegular, color: colors.neutral400, textAlign: 'center' },
}));
