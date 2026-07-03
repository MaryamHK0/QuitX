import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';

// Main function — returns full streak data for a user
export async function getStreakData(userId) {
  try {
    const entries = await fetchAllEntries(userId);
    const activeDays = getUniqueSortedDays(entries);

    const currentStreak = calculateCurrentStreak(activeDays);
    const longestStreak = calculateLongestStreak(activeDays);
    const lastActiveDate = activeDays[activeDays.length - 1] || null;
    const isStreakBroken = checkIfBroken(activeDays);
    const recoveryMessage = getRecoveryMessage(currentStreak, isStreakBroken);

    return {
      currentStreak,
      longestStreak,
      lastActiveDate,
      isStreakBroken,
      recoveryMessage,
      totalActiveDays: activeDays.length,
    };
  } catch (error) {
    console.error('Error getting streak data:', error);
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      isStreakBroken: false,
      recoveryMessage: '',
      totalActiveDays: 0,
    };
  }
}

async function fetchAllEntries(userId) {
  const q = query(collection(db, 'entries'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => d.data());
}

function getUniqueSortedDays(entries) {
  const days = [...new Set(entries.map(e => e.date))];
  return days.sort();
}

// Count consecutive days ending today or yesterday
export function calculateCurrentStreak(activeDays) {
  if (activeDays.length === 0) return 0;

  let streak = 0;
  const today = new Date();

  // Start from today, walk backwards
  const checkDate = new Date(today);

  while (true) {
    const dateStr = checkDate.toISOString().split('T')[0];
    if (activeDays.includes(dateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      // Allow one day gap (yesterday counts as still active)
      if (streak === 0) {
        checkDate.setDate(checkDate.getDate() - 1);
        const yesterdayStr = checkDate.toISOString().split('T')[0];
        if (activeDays.includes(yesterdayStr)) {
          continue;
        }
      }
      break;
    }
  }

  return streak;
}

// Find the longest ever streak in history
export function calculateLongestStreak(activeDays) {
  if (activeDays.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < activeDays.length; i++) {
    const prev = new Date(activeDays[i - 1]);
    const curr = new Date(activeDays[i]);
    const diffDays = (curr - prev) / (1000 * 60 * 60 * 24);

    if (diffDays === 1) {
      current++;
      if (current > longest) longest = current;
    } else {
      current = 1;
    }
  }

  return longest;
}

// Streak is broken if last active day was more than 1 day ago
function checkIfBroken(activeDays) {
  if (activeDays.length === 0) return false;
  const lastDay = new Date(activeDays[activeDays.length - 1]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = (today - lastDay) / (1000 * 60 * 60 * 24);
  return diffDays > 1;
}

// Human-readable message based on streak state
function getRecoveryMessage(currentStreak, isStreakBroken) {
  if (isStreakBroken && currentStreak === 0) {
    return "Streak broken — but every champion restarts. Today is Day 1.";
  }
  if (currentStreak === 0) return "Log a habit today to start your streak!";
  if (currentStreak === 1) return "Day 1 — the hardest step is always the first.";
  if (currentStreak < 7) return `${currentStreak} days strong — keep the chain alive!`;
  if (currentStreak < 14) return `${currentStreak} days — you're building real momentum!`;
  if (currentStreak < 30) return `${currentStreak} days — this is becoming a lifestyle.`;
  return `${currentStreak} days — absolute discipline. Legendary.`;
}

// Emoji based on streak length
export function getStreakEmoji(streak) {
  if (streak >= 30) return '💎';
  if (streak >= 14) return '🔥';
  if (streak >= 7) return '⚡';
  if (streak >= 3) return '✨';
  if (streak >= 1) return '🌱';
  return '💤';
}