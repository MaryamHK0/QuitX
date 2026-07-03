import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '../firebase/config';

// Get user profile
export async function getUserProfile(userId) {
  try {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        success: true,
        profile: docSnap.data(),
      };
    }

    return {
      success: false,
      profile: null,
    };
  } catch (error) {
    console.error(error);
    return {
      success: false,
      profile: null,
    };
  }
}

// Create profile
export async function createUserProfile(userId, data) {
  try {
    await setDoc(doc(db, 'users', userId), {
      ...data,
      createdAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error) {
    console.error(error);
    return { success: false };
  }
}

// Update profile
export async function updateUserProfile(userId, data) {
  try {
    await updateDoc(doc(db, 'users', userId), data);

    return { success: true };
  } catch (error) {
    console.error(error);
    return { success: false };
  }
}