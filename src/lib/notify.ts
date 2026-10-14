// Avisos multiplataforma: Alert nativo en iOS/Android y window.alert / window.confirm en web
// (Alert.alert de React Native no hace nada en react-native-web).
import { Alert, Platform } from 'react-native';

export function notify(title: string, message: string, onClose?: () => void) {
  if (Platform.OS === 'web') {
    globalThis.alert?.(`${title}\n\n${message}`);
    onClose?.();
    return;
  }
  Alert.alert(title, message, [{ text: 'Entendido', onPress: onClose }]);
}

type ConfirmOptions = {
  confirmText?: string;
  cancelText?: string;
  /** Pinta el botón de confirmar en rojo en iOS (salir sin guardar, eliminar…) */
  destructive?: boolean;
};

/** Pregunta con dos botones. Resuelve true si el usuario confirma. */
export function confirm(
  title: string,
  message: string,
  { confirmText = 'Aceptar', cancelText = 'Cancelar', destructive = false }: ConfirmOptions = {},
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? false);
  }
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      // Android: tocar fuera del diálogo equivale a cancelar
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
