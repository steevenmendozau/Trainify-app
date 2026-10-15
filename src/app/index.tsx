// Ruta "/" — decide a dónde entrar según la sesión (el layout raíz ya protege cada grupo).
import { Redirect } from 'expo-router';

import { useAuth } from '@/providers/auth-provider';

export default function Index() {
  const { session, profile, profileLoading } = useAuth();
  if (!session || profileLoading) return <Redirect href="/welcome" />;
  if (!profile?.onboarding_completed_at) return <Redirect href="/onboarding/goal" />;
  return <Redirect href="/home" />;
}
