// Elegir una imagen de la galería y leerla en memoria para subirla (RF-06).
// Web: <input type="file"> del navegador. iOS/Android: galería del sistema, recortada a la
// proporción pedida (1:1 por defecto) y comprimida a JPEG, así casi nunca pasa del límite de 2 MB.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { getThumbnailAsync } from 'expo-video-thumbnails';

import { MAX_VIDEO_SECONDS, SEQUENCE_MAX, type ExerciseMediaFile } from '@/services/exercise.service';
import { strings } from '@/i18n';

export type PickedImage = { uri: string; file: ExerciseMediaFile };

const MIME_BY_EXTENSION: Record<string, string> = {
  webp: 'image/webp',
  gif: 'image/gif',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
};

function guessMime(asset: ImagePicker.ImagePickerAsset) {
  if (asset.mimeType) return asset.mimeType;
  const ext = (asset.fileName ?? asset.uri).split('?')[0]!.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[ext] ?? 'application/octet-stream';
}

/** Devuelve null si el usuario cancela. Lanza Error con un mensaje para el usuario si no hay permiso. */
export async function pickImage(aspect: [number, number] = [1, 1]): Promise<PickedImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error(strings().exercises.errors.photosPermission);

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.8,
  });
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  // fetch lee tanto blob: (web) como file:// (nativo) y da los bytes reales para medir el tamaño
  const body = await fetch(asset.uri).then((r) => r.arrayBuffer());
  return { uri: asset.uri, file: { body, mimeType: guessMime(asset), size: body.byteLength } };
}

// ─── Secuencia de fotos y video (demostración de ejercicios propios) ─────────


export type PickedVideo = PickedImage & { durationSec: number | null };

/**
 * Varias fotos en el orden en que se tocaron. Cada una se achica a 1080 px de ancho y se
 * comprime a JPEG: una foto de cámara pesa 3–5 MB y el límite por imagen es 2 MB.
 */
export async function pickImageSequence(): Promise<PickedImage[] | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error(strings().exercises.errors.photosPermission);

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    orderedSelection: true,
    selectionLimit: SEQUENCE_MAX,
    quality: 1,
  });
  if (result.canceled || result.assets.length === 0) return null;

  return Promise.all(
    result.assets.map(async (asset) => {
      const resized = await ImageManipulator.manipulate(asset.uri).resize({ width: 1080 }).renderAsync();
      const saved = await resized.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
      const body = await fetch(saved.uri).then((r) => r.arrayBuffer());
      return { uri: saved.uri, file: { body, mimeType: 'image/jpeg', size: body.byteLength } };
    }),
  );
}

/** Un video de la galería. La duración y el peso se validan después (validateExerciseMedia). */
export async function pickVideo(): Promise<PickedVideo | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error(strings().exercises.errors.photosPermission);

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'],
    // En iOS deja recortar el video antes de elegirlo
    allowsEditing: true,
    videoMaxDuration: MAX_VIDEO_SECONDS,
    videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
  });
  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const body = await fetch(asset.uri).then((r) => r.arrayBuffer());
  return {
    uri: asset.uri,
    durationSec: asset.duration != null ? asset.duration / 1000 : null,
    file: { body, mimeType: guessMime(asset), size: body.byteLength },
  };
}

/**
 * Primer cuadro del video como JPEG, para las tarjetas del banco. En web no hay forma de sacarlo
 * sin cargar el video en un <video>: devuelve null y la tarjeta muestra el ícono por defecto.
 */
export async function videoThumbnail(videoUri: string): Promise<PickedImage | null> {
  try {
    const { uri } = await getThumbnailAsync(videoUri, { time: 0, quality: 0.7 });
    const body = await fetch(uri).then((r) => r.arrayBuffer());
    return { uri, file: { body, mimeType: 'image/jpeg', size: body.byteLength } };
  } catch {
    return null;
  }
}
