import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// FR16/FR17: returns a data-URI string (kept inside the database) or null.
// Cancelling or denying permission just returns null - the app keeps the current photo.
export async function pickPhoto() {
  try {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Gallery access was denied, so your photo was not changed.', [{ text: 'OK' }]);
      return null;
    }
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.4, base64: true,
    });
    if (r.canceled || !r.assets?.[0]?.base64) return null;
    return `data:image/jpeg;base64,${r.assets[0].base64}`;
  } catch (e) {
    return null;
  }
}
