import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';

export async function getWeeklyReport(userId) {
  try {
    // Get this week's entries
    const thisWeekEntries = await fetchEntriesForDays(userId, 7);
    const lastWeekEntries = await fetchEntriesForDays(userId, 14, 7);

    // Group by date
    const thisWeekByDate = groupEntriesByDate(thisWeekEntries, 7);
    const lastWeekByDate = groupEntriesByDate(lastWeekEntries, 14, 7);

    // Calculate this week's stats
    const thisWeekScores = Object.values(thisWeekByDate);
    const lastWeekScores = Object.values(lastWeekByDate);

    const totalScore = thisWeekScores.reduce((sum, s) => sum + s, 0);
    const activeDays = thisWeekScores.filter(s => s !== 0).length;
    const averageScore = activeDays > 0
      ? Math.round(totalScore / activeDays)
      : 0;

    // Best and worst day
    const dateEntries = Object.entries(thisWeekByDate);
    const bestEntry = dateEntries.reduce((best, curr) =>
      curr[1] > best[1] ? curr : best, dateEntries[0]);
    const worstEntry = dateEntries.reduce((worst, curr) =>
      curr[1] < worst[1] ? curr : worst, dateEntries[0]);

    // Trend — compare this week avg to last week avg
    const lastWeekTotal = lastWeekScores.reduce((sum, s) => sum + s, 0);
    const lastWeekActive = lastWeekScores.filter(s => s !== 0).length;
    const lastWeekAvg = lastWeekActive > 0
      ? Math.round(lastWeekTotal / lastWeekActive)
      : 0;

    let trend = 'stable';
    if (averageScore > lastWeekAvg + 2) trend = 'improving';
    if (averageScore < lastWeekAvg - 2) trend = 'declining';

    // Habit breakdown — how many times each habit was logged
    const habitMap = {};
    thisWeekEntries.forEach(entry => {
      if (!habitMap[entry.habitName]) {
        habitMap[entry.habitName] = { count: 0, totalScore: 0 };
      }
      habitMap[entry.habitName].count += 1;
      habitMap[entry.habitName].totalScore += entry.score;
    });

    const habitBreakdown = Object.entries(habitMap).map(([name, data]) => ({
      name,
      count: data.count,
      totalScore: data.totalScore,
    })).sort((a, b) => b.totalScore - a.totalScore);

    // Motivational message based on trend
    const message = generateMessage(trend, totalScore, activeDays);

    return {
      totalScore,
      averageScore,
      totalDaysTracked: activeDays,
      bestDay: {
        date: formatDate(bestEntry[0]),
        score: bestEntry[1],
      },
      worstDay: {
        date: formatDate(worstEntry[0]),
        score: worstEntry[1],
      },
      trend,
      habitBreakdown,
      message,
    };

  } catch (error) {
    console.error('Error generating report:', error);
    return null;
  }
}

async function fetchEntriesForDays(userId, daysAgo, skipDays = 0) {
  const endDate = new Date();
  endDate.setDate(endDate.getDate() - skipDays);
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysAgo);

  const startStr = startDate.toISOString().split('T')[0];
  const endStr = endDate.toISOString().split('T')[0];

  const q = query(
    collection(db, 'entries'),
    where('userId', '==', userId),
    where('date', '>=', startStr),
    where('date', '<=', endStr)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
}

function groupEntriesByDate(entries, daysAgo, skipDays = 0) {
  const result = {};
  for (let i = daysAgo - 1; i >= skipDays; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    result[key] = 0;
  }
  entries.forEach(entry => {
    if (result[entry.date] !== undefined) {
      result[entry.date] += entry.score;
    }
  });
  return result;
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function generateMessage(trend, totalScore, activeDays) {
  if (activeDays === 0) {
    return "No habits logged this week. Every journey starts with a single step — open the Dashboard and log your first habit today.";
  }
  if (trend === 'improving') {
    return "You're on an upward trajectory this week. Your consistency is building momentum — keep going and don't break the chain.";
  }
  if (trend === 'declining') {
    return "This week was tough, but that's part of the journey. Every setback is data, not failure. Refocus on one habit tomorrow and build from there.";
  }
  return "You're holding steady this week. Consistency is underrated — staying stable is still progress. Push for one extra habit log tomorrow.";
}