import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ComingSoon } from '@/components/ui/coming-soon';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';

export default function ProfileScreen() {
  const { profile } = useAuth();
  return (
    <ComingSoon title={`@${profile?.username ?? ''}`} description="Tu perfil, logros y progreso. Próximamente.">
      <View style={{ marginTop: 12 }}>
        <Button title="Cerrar sesión" variant="ghost" onPress={() => authService.signOut()} />
      </View>
    </ComingSoon>
  );
}
