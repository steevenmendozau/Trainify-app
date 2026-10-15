import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ComingSoon } from '@/components/ui/coming-soon';
import { ThemeSelector } from '@/components/ui/theme-selector';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';

export default function ProfileScreen() {
  const { profile } = useAuth();
  return (
    <ComingSoon title={`@${profile?.username ?? ''}`} description="Tu perfil, logros y progreso. Próximamente.">
      <View style={{ marginTop: 12, gap: 24 }}>
        <ThemeSelector />
        <Button title="Cerrar sesión" variant="ghost" onPress={() => authService.signOut()} />
      </View>
    </ComingSoon>
  );
}
