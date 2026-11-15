// Guarda una imagen local (file://) en la galería del teléfono.
// Hay una versión .web.ts aparte: expo-media-library no tiene implementación web y con solo
// importarlo la app web deja de cargar.
import * as MediaLibrary from 'expo-media-library';

/** false si el usuario no dio permiso para guardar en sus fotos */
export async function saveImageToLibrary(uri: string): Promise<boolean> {
  const { granted } = await MediaLibrary.requestPermissionsAsync(true);
  if (!granted) return false;
  await MediaLibrary.Asset.create(uri);
  return true;
}

export const canSaveImages = true;
