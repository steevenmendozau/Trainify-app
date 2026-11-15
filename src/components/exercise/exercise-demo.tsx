// Demostración de un ejercicio, sea cual sea su formato:
//   video (media_url .mp4/.mov) → en bucle y sin sonido mientras playing; si no, la miniatura
//   secuencia (sin media_url y 2+ fotos en media_urls) → pasa las fotos como un GIF mientras playing
//   imagen/GIF (media_url) → el GIF animado mientras playing; si no, la foto fija (poster)
// Los ejercicios del banco traen media_url animado y dos fotos en media_urls: siguen el caso imagen.
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

/** Cuánto dura cada foto de una secuencia */
const FRAME_MS = 600;

const isVideo = (url: string | null | undefined) => !!url && /\.(mp4|mov)(\?|$)/i.test(url);

type Props = {
  mediaUrl: string | null;
  frames: string[];
  /** Foto fija cuando no se está reproduciendo (y mientras carga) */
  poster: string | null;
  playing: boolean;
  /**
   * Fuerza el formato en vez de deducirlo de la URL. Hace falta en la vista previa de "Crear
   * ejercicio": en web el video elegido es un blob: sin extensión.
   */
  kind?: 'image' | 'sequence' | 'video';
};

/** true si hay algo que reproducir además de la foto fija */
export function hasPlayableDemo({ mediaUrl, frames, poster }: Omit<Props, 'playing' | 'kind'>) {
  if (isVideo(mediaUrl)) return true;
  if (!mediaUrl) return frames.length > 1;
  return mediaUrl !== poster;
}

export function ExerciseDemo({ mediaUrl, frames, poster, playing, kind }: Props) {
  if (kind === 'video' || (!kind && isVideo(mediaUrl))) {
    return playing ? <VideoDemo url={mediaUrl!} /> : <Still uri={poster} />;
  }
  if (kind === 'sequence' || (!kind && !mediaUrl && frames.length > 1)) {
    return playing ? <SequenceDemo frames={frames} /> : <Still uri={frames[0] ?? poster} />;
  }
  return <Still uri={playing ? (mediaUrl ?? poster) : (poster ?? mediaUrl)} placeholder={poster} />;
}

function Still({ uri, placeholder }: { uri: string | null | undefined; placeholder?: string | null }) {
  if (!uri) return null;
  return (
    <Image
      source={{ uri }}
      placeholder={placeholder && placeholder !== uri ? { uri: placeholder } : undefined}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      transition={150}
    />
  );
}

function VideoDemo({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
}

function SequenceDemo({ frames }: { frames: string[] }) {
  const [index, setIndex] = useState(0);
  // Se descargan todas de entrada para que la primera vuelta no parpadee
  useEffect(() => {
    Image.prefetch(frames);
  }, [frames]);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % frames.length), FRAME_MS);
    return () => clearInterval(timer);
  }, [frames.length]);
  // Sin transición: un fundido entre fotos se ve como un video borroso, no como un GIF
  return <Image source={{ uri: frames[index] }} style={StyleSheet.absoluteFill} contentFit="cover" />;
}
