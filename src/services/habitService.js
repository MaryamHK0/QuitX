import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Get all habits for a user
export async function getUserHabits(userId) {
  try {
    const q = query(
      collection(db, 'habits'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error('Error getting habits:', error);
    return [];
  }
}

// Dashboard uses this (same as getUserHabits)
export async function getTodayHabits(userId) {
  return await getUserHabits(userId);
}

// Add a new habit
export async function addHabit(userId, habit) {
  try {
    await addDoc(collection(db, 'habits'), {
  userId,
  name: habit.name,
  score: habit.score,
  type: habit.type,
  emoji: habit.emoji || (habit.type === 'good' ? '✅' : '⚠️'),
  color: habit.color || (habit.type === 'good' ? '#4CAF50' : '#EF4444'),
  createdAt: Timestamp.now(),
});

    return { success: true };
  } catch (error) {
    console.error('Error adding habit:', error);
    return { success: false };
  }
}

// Delete a habit
export async function deleteHabit(userId, habitId) {
  try {
    await deleteDoc(doc(db, 'habits', habitId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting habit:', error);
    return { success: false };
  }
}

// Log a habit
export async function logHabit(userId, habit) {
  try {
    await addDoc(collection(db, 'entries'), {
      userId,
      habitId: habit.id,
      habitName: habit.name,
      score: habit.score,
      type: habit.type,
      timestamp: Timestamp.now(),
      date: new Date().toISOString().split('T')[0],
    });

    return { success: true };
  } catch (error) {
    console.error('Error logging habit:', error);
    return { success: false };
  }
}

// Calculate today's score
export async function getTodayScore(userId) {
  try {
    const today = new Date().toISOString().split('T')[0];

    const q = query(
      collection(db, 'entries'),
      where('userId', '==', userId),
      where('date', '==', today)
    );

    const snapshot = await getDocs(q);

    let total = 0;

    snapshot.forEach(doc => {
      total += doc.data().score;
    });

    return total;
  } catch (error) {
    console.error('Error getting score:', error);
    return 0;
  }
}

export async function updateHabit(habitId, updates) {
  try {
    await updateDoc(doc(db, 'habits', habitId), updates);
    return { success: true };
  } catch (error) {
    console.error('Error updating habit:', error);
    return { success: false };
  }
}

export async function getYesterdayScore(userId) {
  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const q = query(
      collection(db, 'entries'),
      where('userId', '==', userId),
      where('date', '==', yesterdayStr)
    );
    const snapshot = await getDocs(q);
    let total = 0;
    snapshot.docs.forEach(doc => { total += doc.data().score; });
    return total;
  } catch (error) {
    return 0;
  }
}