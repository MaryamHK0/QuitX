import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCVJGpp4D-o5U3pQ8B3fo8-hwYFiYoPqf0",
  authDomain: "quitx-3c8c0.firebaseapp.com",
  projectId: "quitx-3c8c0",
  storageBucket: "quitx-3c8c0.firebasestorage.app",
  messagingSenderId: "889974276876",
  appId: "1:889974276876:web:f4bb13b5c036469fe7bf29"
};

const app = initializeApp(firebaseConfig);

const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

const db = getFirestore(app);

export { app, auth, db };