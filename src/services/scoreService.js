import {
  collection,
  getDocs,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';

export async function getScoreHistory(userId, range) {
  try {
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 90;
    const entries = await fetchEntries(userId, days);
    const grouped = groupByDate(entries, days);
    const chartData = buildChartData(grouped);
    const stats = calculateStats(chartData);

    const maxAbsScore = Math.max(
      ...chartData.map(item => Math.abs(item.score)),
      1
    );

    return {
      chartData,
      stats,
      maxAbsScore,
    };
  } catch (error) {
    console.error('Error getting score history:', error);
    return {
      chartData: [],
      stats: { best: 0, worst: 0, average: 0, total: 0 },
    };
  }
}

async function fetchEntries(userId, days) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startStr = startDate.toISOString().split('T')[0];
  const q = query(
    collection(db, 'entries'),
    where('userId', '==', userId),
    where('date', '>=', startStr)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
}

function groupByDate(entries, days) {
  const result = {};
  for (let i = days - 1; i >= 0; i--) {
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

function buildChartData(grouped) {
  return Object.entries(grouped).map(([date, score]) => {
    const d = new Date(date);
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    return { day: label, score, date };
  });
}

function calculateStats(chartData) {
  if (chartData.length === 0) {
    return { best: 0, worst: 0, average: 0, total: 0 };
  }
  const scores = chartData.map(d => d.score);
  const total = scores.reduce((sum, s) => sum + s, 0);
  const best = Math.max(...scores);
  const worst = Math.min(...scores);
  const average = Math.round(total / scores.length);
  return { best, worst, average, total };
}