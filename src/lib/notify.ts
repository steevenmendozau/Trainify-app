// Aviso simple multiplataforma: Alert nativo en iOS/Android y window.alert en web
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
