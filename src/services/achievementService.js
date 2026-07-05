import {
  collection,
  getDocs,
  query,
  where,
  doc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';

export const ALL_ACHIEVEMENTS = [
  // First steps
  {
    id: 'first_log',
    title: 'First Step',
    description: 'Log your very first habit',
    icon: '👣',
    category: 'beginner',
    rarity: 'common',
  },
  {
    id: 'first_win',
    title: 'First Win',
    description: 'Get your first positive daily score',
    icon: '⭐',
    category: 'score',
    rarity: 'common',
  },
  {
    id: 'habit_builder',
    title: 'Habit Builder',
    description: 'Create 5 or more habits',
    icon: '🏗️',
    category: 'milestone',
    rarity: 'common',
  },

  // Streaks
  {
    id: 'streak_3',
    title: '3-Day Streak',
    description: 'Log habits 3 days in a row',
    icon: '🔥',
    category: 'consistency',
    rarity: 'common',
  },
  {
    id: 'streak_7',
    title: 'Week Warrior',
    description: 'Log habits 7 days in a row',
    icon: '⚡',
    category: 'consistency',
    rarity: 'uncommon',
  },
  {
    id: 'streak_14',
    title: 'Two Weeks Strong',
    description: '14 days in a row',
    icon: '💫',
    category: 'consistency',
    rarity: 'uncommon',
  },
  {
    id: 'consistency_master',
    title: 'Consistency Master',
    description: '30 days in a row',
    icon: '🏆',
    category: 'consistency',
    rarity: 'rare',
  },
  {
    id: 'iron_will',
    title: 'Iron Will',
    description: '100 days in a row',
    icon: '💎',
    category: 'consistency',
    rarity: 'legendary',
  },

  // Score
  {
    id: 'beat_yesterday',
    title: 'Beat Yesterday',
    description: 'Score higher than the previous day',
    icon: '📈',
    category: 'score',
    rarity: 'common',
  },
  {
    id: 'first_positive_week',
    title: 'Positive Week',
    description: 'Finish a week with positive total',
    icon: '🌟',
    category: 'score',
    rarity: 'uncommon',
  },
  {
    id: 'century_club',
    title: 'Century Club',
    description: 'Reach a cumulative score of 100',
    icon: '💯',
    category: 'milestone',
    rarity: 'uncommon',
  },
  {
    id: 'score_500',
    title: 'High Scorer',
    description: 'Reach a cumulative score of 500',
    icon: '🚀',
    category: 'milestone',
    rarity: 'rare',
  },
  {
    id: 'perfect_day',
    title: 'Perfect Day',
    description: 'Log all your habits in one day',
    icon: '✨',
    category: 'score',
    rarity: 'uncommon',
  },

  // Recovery
  {
    id: 'comeback_king',
    title: 'Comeback King',
    description: 'Positive score after a negative day',
    icon: '👑',
    category: 'recovery',
    rarity: 'uncommon',
  },
  {
    id: 'recovery_hero',
    title: 'Recovery Hero',
    description: 'Best score after your worst week',
    icon: '🦸',
    category: 'recovery',
    rarity: 'rare',
  },
  {
    id: 'bounce_back',
    title: 'Bounce Back',
    description: 'Recover a 3-day streak after missing 2 days',
    icon: '⚔️',
    category: 'recovery',
    rarity: 'uncommon',
  },

  // Time based
  {
    id: 'morning_warrior',
    title: 'Morning Warrior',
    description: 'Log a habit before 9am on 5 days',
    icon: '🌅',
    category: 'time',
    rarity: 'uncommon',
  },
  {
    id: 'night_owl',
    title: 'Night Owl',
    description: 'Log a habit after 10pm on 5 days',
    icon: '🦉',
    category: 'time',
    rarity: 'uncommon',
  },

  // Volume
  {
    id: 'log_50',
    title: 'Getting Serious',
    description: 'Log habits 50 times total',
    icon: '🎯',
    category: 'milestone',
    rarity: 'uncommon',
  },
  {
    id: 'log_legend',
    title: 'Log Legend',
    description: 'Log habits 100 times total',
    icon: '🏅',
    category: 'milestone',
    rarity: 'rare',
  },
  {
    id: 'log_500',
    title: 'Unstoppable',
    description: 'Log habits 500 times total',
    icon: '🌊',
    category: 'milestone',
    rarity: 'legendary',
  },

  // Special
  {
    id: 'no_bad_day',
    title: 'Clean Day',
    description: 'A full day with zero bad habit logs',
    icon: '🕊️',
    category: 'special',
    rarity: 'common',
  },
  {
    id: 'week_no_bad',
    title: 'Clean Week',
    description: 'Full week with zero bad habit logs',
    icon: '🌿',
    category: 'special',
    rarity: 'rare',
  },
  {
    id: 'all_good',
    title: 'All Green',
    description: 'All habits logged are good habits in a day',
    icon: '💚',
    category: 'special',
    rarity: 'uncommon',
  },
  {
    id: 'early_bird',
    title: 'Early Bird',
    description: 'Log 3 habits before 8am in one day',
    icon: '🐦',
    category: 'time',
    rarity: 'rare',
  },
];

export async function checkAndAwardAchievements(userId) {
  try {
    const earned = await getEarnedAchievements(userId);
    const earnedIds = earned.map(a => a.id);
    const entries = await getAllEntries(userId);
    const habits = await getAllHabits(userId);
    const newlyEarned = [];

    const activeDays = [...new Set(entries.map(e => e.date))].sort();
    const totalLogs = entries.length;
    const totalScore = entries.reduce((sum, e) => sum + e.score, 0);

    const scoreByDate = {};
    const goodLogsByDate = {};
    const badLogsByDate = {};

    entries.forEach(e => {
      scoreByDate[e.date] = (scoreByDate[e.date] || 0) + e.score;
      if (e.score > 0) {
        goodLogsByDate[e.date] = (goodLogsByDate[e.date] || 0) + 1;
      } else {
        badLogsByDate[e.date] = (badLogsByDate[e.date] || 0) + 1;
      }
    });

    const sortedDates = Object.keys(scoreByDate).sort();
    const currentStreak = calculateStreak(activeDays);

    function check(id, condition) {
      if (!earnedIds.includes(id) && condition) newlyEarned.push(id);
    }

    // First steps
    check('first_log', totalLogs >= 1);
    check('first_win', sortedDates.some(d => scoreByDate[d] > 0));
    check('habit_builder', habits.length >= 5);

    // Streaks
    check('streak_3', currentStreak >= 3);
    check('streak_7', currentStreak >= 7);
    check('streak_14', currentStreak >= 14);
    check('consistency_master', currentStreak >= 30);
    check('iron_will', currentStreak >= 100);

    // Score
    if (!earnedIds.includes('beat_yesterday') && sortedDates.length >= 2) {
      for (let i = 1; i < sortedDates.length; i++) {
        if (scoreByDate[sortedDates[i]] > scoreByDate[sortedDates[i - 1]]) {
          newlyEarned.push('beat_yesterday'); break;
        }
      }
    }
    check('first_positive_week', getLast7DaysTotal(scoreByDate) > 0);
    check('century_club', totalScore >= 100);
    check('score_500', totalScore >= 500);

    // Perfect day — all habits logged
    const totalHabits = habits.length;
    if (!earnedIds.includes('perfect_day') && totalHabits > 0) {
      const today = new Date().toISOString().split('T')[0];
      const todayLogs = entries.filter(e => e.date === today);
      const uniqueHabitsToday = new Set(todayLogs.map(e => e.habitId)).size;
      check('perfect_day', uniqueHabitsToday >= totalHabits);
    }

    // Recovery
    if (!earnedIds.includes('comeback_king') && sortedDates.length >= 2) {
      for (let i = 1; i < sortedDates.length; i++) {
        if (scoreByDate[sortedDates[i - 1]] < 0 && scoreByDate[sortedDates[i]] > 0) {
          newlyEarned.push('comeback_king'); break;
        }
      }
    }

    // Time based
    const morningLogs = entries.filter(e => {
      if (!e.timestamp) return false;
      return new Date(e.timestamp.seconds * 1000).getHours() < 9;
    });
    check('morning_warrior', new Set(morningLogs.map(e => e.date)).size >= 5);

    const nightLogs = entries.filter(e => {
      if (!e.timestamp) return false;
      return new Date(e.timestamp.seconds * 1000).getHours() >= 22;
    });
    check('night_owl', new Set(nightLogs.map(e => e.date)).size >= 5);

    const earlyLogs = entries.filter(e => {
      if (!e.timestamp) return false;
      return new Date(e.timestamp.seconds * 1000).getHours() < 8;
    });
    const earlyByDate = {};
    earlyLogs.forEach(e => {
      earlyByDate[e.date] = (earlyByDate[e.date] || 0) + 1;
    });
    check('early_bird', Object.values(earlyByDate).some(count => count >= 3));

    // Volume
    check('log_50', totalLogs >= 50);
    check('log_legend', totalLogs >= 100);
    check('log_500', totalLogs >= 500);

    // Special — clean days
    check('no_bad_day', Object.keys(goodLogsByDate).some(d => !badLogsByDate[d]));
    check('week_no_bad', (() => {
      for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        if (badLogsByDate[key]) return false;
        if (!goodLogsByDate[key]) return false;
      }
      return true;
    })());
    check('all_good', Object.keys(goodLogsByDate).some(d => !badLogsByDate[d] && goodLogsByDate[d] > 0));

    const now = new Date().toISOString();
    for (const id of newlyEarned) {
      await setDoc(doc(db, 'achievements', `${userId}_${id}`), {
        userId,
        achievementId: id,
        earnedAt: now,
      });
    }

    return newlyEarned;
  } catch (error) {
    console.error('Error checking achievements:', error);
    return [];
  }
}

export async function getEarnedAchievements(userId) {
  try {
    const q = query(
      collection(db, 'achievements'),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.data().achievementId,
      earnedAt: doc.data().earnedAt,
    }));
  } catch (error) {
    console.error('Error getting achievements:', error);
    return [];
  }
}

async function getAllEntries(userId) {
  try {
    const q = query(collection(db, 'entries'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => d.data());
  } catch {
    return [];
  }
}

async function getAllHabits(userId) {
  try {
    const q = query(collection(db, 'habits'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => d.data());
  } catch {
    return [];
  }
}

function calculateStreak(activeDays) {
  if (activeDays.length === 0) return 0;
  let streak = 0;
  const checkDate = new Date();
  while (true) {
    const dateStr = checkDate.toISOString().split('T')[0];
    if (activeDays.includes(dateStr)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function getLast7DaysTotal(scoreByDate) {
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    total += scoreByDate[key] || 0;
  }
  return total;
}

export async function getAchievementProgress(userId) {
  try {
    const entries = await getAllEntries(userId);
    const habits = await getAllHabits(userId);
    const activeDays = [...new Set(entries.map(e => e.date))].sort();
    const totalLogs = entries.length;
    const totalScore = entries.reduce((sum, e) => sum + e.score, 0);
    const currentStreak = calculateStreak(activeDays);

    return {
      first_log: { current: Math.min(totalLogs, 1), target: 1 },
      first_win: { current: totalScore > 0 ? 1 : 0, target: 1 },
      streak_3: { current: Math.min(currentStreak, 3), target: 3 },
      streak_7: { current: Math.min(currentStreak, 7), target: 7 },
      streak_14: { current: Math.min(currentStreak, 14), target: 14 },
      consistency_master: { current: Math.min(currentStreak, 30), target: 30 },
      iron_will: { current: Math.min(currentStreak, 100), target: 100 },
      century_club: { current: Math.min(totalScore, 100), target: 100 },
      score_500: { current: Math.min(totalScore, 500), target: 500 },
      log_50: { current: Math.min(totalLogs, 50), target: 50 },
      log_legend: { current: Math.min(totalLogs, 100), target: 100 },
      log_500: { current: Math.min(totalLogs, 500), target: 500 },
      habit_builder: { current: Math.min(habits.length, 5), target: 5 },
    };
  } catch {
    return {};
  }
}