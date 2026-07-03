import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as ImagePicker from 'expo-image-picker';
import { storage } from '../firebase/config';

export async function pickAndUploadProfilePhoto(userId) {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { success: false, message: 'Permission denied' };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled) {
      return { success: false, message: 'Canceled' };
    }

    const uri = result.assets[0].uri;
    const response = await fetch(uri);
    const blob = await response.blob();

    const fileRef = ref(storage, `profilePhotos/${userId}.jpg`);
    await uploadBytes(fileRef, blob);
    const photoURL = await getDownloadURL(fileRef);

    return { success: true, photoURL };
  } catch (error) {
    console.error('Profile photo upload error:', error);
    return { success: false, message: 'Upload failed' };
  }
}