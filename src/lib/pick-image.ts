// Elegir una imagen de la galería y leerla en memoria para subirla (RF-06).
// Web: <input type="file"> del navegador. iOS/Android: galería del sistema, recortada a 1:1 y
// comprimida a JPEG, así casi nunca pasa del límite de 2 MB del bucket.
import * as ImagePicker from 'expo-image-picker';

import type { ExerciseMediaFile } from '@/services/exercise.service';
import { strings } from '@/i18n';

export type PickedImage = { uri: string; file: ExerciseMediaFile };

const MIME_BY_EXTENSION: Record<string, string> = {
  webp: 'image/webp',
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

function guessMime(asset: ImagePicker.ImagePickerAsset) {
  if (asset.mimeType) return asset.mimeType;
  const ext = (asset.fileName ?? asset.uri).split('?')[0]!.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[ext] ?? 'application/octet-stream';
}

/** Devuelve null si el usuario cancela. Lanza Error con un mensaje para el usuario si no hay permiso. */
export async function pickImage(): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error(strings().exercises.errors.photosPermission);

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  // fetch lee tanto blob: (web) como file:// (nativo) y da los bytes reales para medir el tamaño
  const body = await fetch(asset.uri).then((r) => r.arrayBuffer());
  return { uri: asset.uri, file: { body, mimeType: guessMime(asset), size: body.byteLength } };
}
