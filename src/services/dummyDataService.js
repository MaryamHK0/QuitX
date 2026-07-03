import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  Timestamp,
  deleteDoc,
  doc,
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Run this once to populate your account with test data
export async function seedDummyData(userId) {
  try {
    console.log('Seeding dummy data...');

    // Step 1 — Clear existing data first
    await clearUserData(userId);

    // Step 2 — Create habits
    const habits = [
      { name: 'Morning Prayer', score: 20, type: 'good' },
      { name: 'Exercise', score: 15, type: 'good' },
      { name: 'Reading', score: 10, type: 'good' },
      { name: 'Drink Water', score: 5, type: 'good' },
      { name: 'Smoking', score: -15, type: 'bad' },
      { name: 'Late Sleep', score: -10, type: 'bad' },
      { name: 'Junk Food', score: -8, type: 'bad' },
    ];

    const habitDocs = [];
    for (const habit of habits) {
      const ref = await addDoc(collection(db, 'habits'), {
        userId,
        name: habit.name,
        score: habit.score,
        type: habit.type,
        createdAt: Timestamp.now(),
      });
      habitDocs.push({ id: ref.id, ...habit });
    }

    // Step 3 — Create entries for last 30 days
    const today = new Date();

    // Daily patterns — realistic ups and downs
    const patterns = [
      // day offset, habits to log (by name)
      { offset: 29, logs: ['Morning Prayer', 'Exercise', 'Smoking'] },
      { offset: 28, logs: ['Morning Prayer', 'Drink Water', 'Late Sleep', 'Smoking'] },
      { offset: 27, logs: ['Morning Prayer', 'Exercise', 'Reading', 'Drink Water'] },
      { offset: 26, logs: ['Smoking', 'Junk Food', 'Late Sleep'] },
      { offset: 25, logs: ['Morning Prayer', 'Exercise', 'Drink Water'] },
      { offset: 24, logs: ['Morning Prayer', 'Reading', 'Smoking'] },
      { offset: 23, logs: ['Morning Prayer', 'Exercise', 'Reading', 'Drink Water'] },
      { offset: 22, logs: ['Late Sleep', 'Junk Food', 'Smoking'] },
      { offset: 21, logs: ['Morning Prayer', 'Exercise', 'Reading'] },
      { offset: 20, logs: ['Morning Prayer', 'Drink Water', 'Exercise'] },
      { offset: 19, logs: ['Smoking', 'Late Sleep'] },
      { offset: 18, logs: ['Morning Prayer', 'Exercise', 'Reading', 'Drink Water'] },
      { offset: 17, logs: ['Morning Prayer', 'Exercise', 'Drink Water'] },
      { offset: 16, logs: ['Junk Food', 'Late Sleep', 'Smoking'] },
      { offset: 15, logs: ['Morning Prayer', 'Exercise', 'Reading'] },
      { offset: 14, logs: ['Morning Prayer', 'Drink Water', 'Exercise', 'Reading'] },
      { offset: 13, logs: ['Morning Prayer', 'Exercise'] },
      { offset: 12, logs: ['Smoking', 'Junk Food'] },
      { offset: 11, logs: ['Morning Prayer', 'Exercise', 'Reading', 'Drink Water'] },
      { offset: 10, logs: ['Morning Prayer', 'Exercise', 'Reading'] },
      { offset: 9, logs: ['Late Sleep', 'Smoking'] },
      { offset: 8, logs: ['Morning Prayer', 'Exercise', 'Drink Water', 'Reading'] },
      { offset: 7, logs: ['Morning Prayer', 'Exercise', 'Reading', 'Drink Water'] },
      { offset: 6, logs: ['Smoking', 'Late Sleep', 'Junk Food'] },
      { offset: 5, logs: ['Morning Prayer', 'Exercise', 'Reading'] },
      { offset: 4, logs: ['Morning Prayer', 'Exercise', 'Drink Water'] },
      { offset: 3, logs: ['Morning Prayer', 'Reading', 'Drink Water'] },
      { offset: 2, logs: ['Morning Prayer', 'Exercise', 'Reading', 'Drink Water'] },
      { offset: 1, logs: ['Smoking', 'Late Sleep'] },
      { offset: 0, logs: ['Morning Prayer', 'Exercise', 'Reading'] },
    ];

    for (const pattern of patterns) {
      const date = new Date(today);
      date.setDate(date.getDate() - pattern.offset);
      const dateStr = date.toISOString().split('T')[0];

      // Vary the hour for morning warrior achievement
      const hour = pattern.offset % 3 === 0 ? 7 : pattern.offset % 3 === 1 ? 14 : 20;

      for (const habitName of pattern.logs) {
        const habit = habitDocs.find(h => h.name === habitName);
        if (!habit) continue;

        const logTime = new Date(date);
        logTime.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

        await addDoc(collection(db, 'entries'), {
          userId,
          habitId: habit.id,
          habitName: habit.name,
          score: habit.score,
          type: habit.type,
          timestamp: Timestamp.fromDate(logTime),
          date: dateStr,
        });
      }
    }

    console.log('Dummy data seeded successfully!');
    return { success: true };
  } catch (error) {
    console.error('Error seeding dummy data:', error);
    return { success: false, error };
  }
}

// Clear all existing data for this user
export async function clearUserData(userId) {
  try {
    // Delete habits
    const habitsQ = query(collection(db, 'habits'), where('userId', '==', userId));
    const habitsSnap = await getDocs(habitsQ);
    for (const doc of habitsSnap.docs) await deleteDoc(doc.ref);

    // Delete entries
    const entriesQ = query(collection(db, 'entries'), where('userId', '==', userId));
    const entriesSnap = await getDocs(entriesQ);
    for (const doc of entriesSnap.docs) await deleteDoc(doc.ref);

    // Delete achievements
    const achQ = query(collection(db, 'achievements'), where('userId', '==', userId));
    const achSnap = await getDocs(achQ);
    for (const doc of achSnap.docs) await deleteDoc(doc.ref);

    console.log('User data cleared');
    return { success: true };
  } catch (error) {
    console.error('Error clearing data:', error);
    return { success: false };
  }
}