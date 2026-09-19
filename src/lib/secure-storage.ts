// Almacenamiento seguro para la sesión de Supabase (RNF-03: nunca en AsyncStorage en texto plano).
// expo-secure-store usa Keychain (iOS) / Keystore (Android). Algunas versiones de iOS rechazan
// valores de más de ~2 KB y la sesión de Supabase (JWT + refresh token) suele superarlo,
// así que el valor se guarda partido en trozos: <key>.n = cantidad, <key>.0 … <key>.n-1 = partes.
// En web SecureStore no existe: se usa localStorage (solo para desarrollo en navegador).
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CHUNK_SIZE = 1800;
// SecureStore solo acepta claves con [A-Za-z0-9._-]
const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

async function removeChunks(key: string) {
  const count = Number(await SecureStore.getItemAsync(`${key}.n`)) || 0;
  await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(`${key}.${i}`)));
  await SecureStore.deleteItemAsync(`${key}.n`);
}

export const secureStorage = {
  async getItem(rawKey: string): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(rawKey) ?? null;
    const key = safeKey(rawKey);
    const count = Number(await SecureStore.getItemAsync(`${key}.n`));
    if (!count) return null;
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${key}.${i}`)));
    return parts.some((p) => p === null) ? null : parts.join('');
  },

  async setItem(rawKey: string, value: string): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage?.setItem(rawKey, value);
    const key = safeKey(rawKey);
    await removeChunks(key);
    const parts = value.match(new RegExp(`.{1,${CHUNK_SIZE}}`, 'gs')) ?? [''];
    await Promise.all(parts.map((part, i) => SecureStore.setItemAsync(`${key}.${i}`, part)));
    await SecureStore.setItemAsync(`${key}.n`, String(parts.length));
  },

  async removeItem(rawKey: string): Promise<void> {
    if (Platform.OS === 'web') return globalThis.localStorage?.removeItem(rawKey);
    await removeChunks(safeKey(rawKey));
  },
};
