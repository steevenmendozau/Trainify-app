// Pestaña "+". Al tocarla, (tabs)/_layout cancela el cambio de pestaña y abre /playlist/edit encima.
// Esta pantalla solo se ve si alguien llega a /create por URL: ofrece los mismos accesos.
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ComingSoon } from '@/components/ui/coming-soon';
import { useI18n } from '@/i18n';

export default function CreateScreen() {
  const { t } = useI18n();
  return (
    <ComingSoon title={t.home.createTitle} description={t.home.createSubtitle}>
      <View style={styles.actions}>
        <Button title={t.home.newRoutine} onPress={() => router.push('/playlist/edit')} />
        <Button title={t.home.seeExercises} variant="ghost" onPress={() => router.push('/exercises')} />
      </View>
    </ComingSoon>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 12, marginTop: 8 },
});
