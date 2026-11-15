// En web no hay galería: la pantalla de compartir avisa en vez de guardar (ver save-image.ts).
export async function saveImageToLibrary(_uri: string): Promise<boolean> {
  throw new Error('saveImageToLibrary no está disponible en web');
}

export const canSaveImages = false;
