// Avisos multiplataforma: Alert nativo en iOS/Android y, en web, el diálogo propio de la app
// (<DialogHost />). Alert.alert de React Native no hace nada en react-native-web, y window.confirm
// no es confiable: algunos navegadores y vistas embebidas lo bloquean y devuelve false sin mostrarse.
import { Alert, Platform } from 'react-native';
import { strings } from '@/i18n';

type ConfirmOptions = {
  confirmText?: string;
  cancelText?: string;
  /** Pinta el botón de confirmar en rojo (salir sin guardar, eliminar…) */
  destructive?: boolean;
};

export type WebDialogRequest = {
  title: string;
  message: string;
  /** Solo un botón (aviso) o dos (confirmación) */
  kind: 'alert' | 'confirm';
  confirmText: string;
  cancelText: string;
  destructive: boolean;
  resolve: (confirmed: boolean) => void;
};

// Lo registra <DialogHost /> al montarse en el layout raíz
let showWebDialog: ((request: WebDialogRequest) => void) | null = null;

export function registerWebDialog(show: typeof showWebDialog) {
  showWebDialog = show;
}

export function notify(title: string, message: string, onClose?: () => void) {
  if (Platform.OS === 'web') {
    if (!showWebDialog) {
      globalThis.alert?.(`${title}\n\n${message}`);
      onClose?.();
      return;
    }
    showWebDialog({
      title,
      message,
      kind: 'alert',
      confirmText: strings().common.ok,
      cancelText: '',
      destructive: false,
      resolve: () => onClose?.(),
    });
    return;
  }
  Alert.alert(title, message, [{ text: strings().common.ok, onPress: onClose }]);
}

/** Pregunta con dos botones. Resuelve true si el usuario confirma. */
export function confirm(
  title: string,
  message: string,
  { confirmText = strings().common.accept, cancelText = strings().common.cancel, destructive = false }: ConfirmOptions = {},
): Promise<boolean> {
  if (Platform.OS === 'web') {
    const show = showWebDialog;
    if (!show) return Promise.resolve(globalThis.confirm?.(`${title}\n\n${message}`) ?? false);
    return new Promise((resolve) =>
      show({ title, message, kind: 'confirm', confirmText, cancelText, destructive, resolve }),
    );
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
