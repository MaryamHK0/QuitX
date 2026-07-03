import { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  SafeAreaView, StatusBar, TouchableOpacity,
  ActivityIndicator, Dimensions, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { auth } from '../firebase/config';
import { getWeeklyReport } from '../services/reportService';

const { width } = Dimensions.get('window');

export default function ReportScreen() {
  const { colors, isDark } = useTheme();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const trendAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const trendScale = useRef(new Animated.Value(0.85)).current;
  const refreshSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(headerAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }).start();
    loadReport();
  }, []);

  async function loadReport() {
    setLoading(true);
    trendAnim.setValue(0);
    contentAnim.setValue(0);
    trendScale.setValue(0.85);
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    const data = await getWeeklyReport(userId);
    setReport(data);
    setLoading(false);
    Animated.stagger(100, [
      Animated.spring(trendAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
      Animated.spring(trendScale, { toValue: 1, useNativeDriver: true, tension: 60 }),
      Animated.spring(contentAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 9 }),
    ]).start();
  }

  async function handleRefresh() {
    Animated.sequence([
      Animated.timing(refreshSpin, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start(() => refreshSpin.setValue(0));
    await loadReport();
  }

  function getTrendData() {
    if (!report) return { color: colors.textSecondary, emoji: '📊', label: 'No data', icon: 'remove' };
    if (report.trend === 'improving') return { color: colors.success, emoji: '🚀', label: 'Improving', icon: 'trending-up' };
    if (report.trend === 'declining') return { color: colors.danger, emoji: '📉', label: 'Declining', icon: 'trending-down' };
    return { color: colors.textSecondary, emoji: '⚖️', label: 'Stable', icon: 'remove' };
  }

  const trend = getTrendData();
  const s = makeStyles(colors);

  const spinDeg = refreshSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header */}
        <Animated.View style={[s.header, {
          opacity: headerAnim,
          transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
        }]}>
          <View>
            <Text style={s.headerTitle}>Weekly Report</Text>
            <Text style={s.headerSubtitle}>Auto-generated from your data</Text>
          </View>
          <TouchableOpacity style={s.refreshBtn} onPress={handleRefresh} activeOpacity={0.7}>
            <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
              <Ionicons name="refresh-outline" size={20} color={colors.primary} />
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>

        {loading ? (
          <View style={s.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={s.loadingText}>Crunching your numbers...</Text>
          </View>

        ) : !report || report.totalDaysTracked === 0 ? (
          <Animated.View style={[s.emptyBox, { opacity: trendAnim }]}>
            <Text style={{ fontSize: 64, marginBottom: 16 }}>📋</Text>
            <Text style={s.emptyTitle}>No data yet</Text>
            <Text style={s.emptySubtitle}>
              Log habits on the Dashboard for a few days and your weekly report will appear here automatically.
            </Text>
          </Animated.View>

        ) : (
          <>
            {/* Trend Hero */}
            <Animated.View style={[s.trendCard, {
              borderColor: trend.color + '55',
              opacity: trendAnim,
              transform: [{ scale: trendScale }],
            }]}>
              <View style={[s.trendIconBg, { backgroundColor: trend.color + '18' }]}>
                <Text style={{ fontSize: 44 }}>{trend.emoji}</Text>
              </View>
              <Text style={[s.trendLabel, { color: trend.color }]}>{trend.label}</Text>
              <Text style={s.trendSub}>compared to last week</Text>

              <View style={[s.trendStatsRow, { backgroundColor: colors.surface }]}>
                {[
                  { label: 'Total', value: report.totalScore > 0 ? `+${report.totalScore}` : `${report.totalScore}`, color: trend.color },
                  { label: 'Avg/Day', value: report.averageScore > 0 ? `+${report.averageScore}` : `${report.averageScore}`, color: trend.color },
                  { label: 'Active', value: `${report.totalDaysTracked}/7`, color: colors.primary },
                ].map((item, i, arr) => (
                  <View key={i} style={[s.trendStatItem, i < arr.length - 1 && { borderRightWidth: 1, borderRightColor: colors.border }]}>
                    <Text style={[s.trendStatValue, { color: item.color }]}>{item.value}</Text>
                    <Text style={s.trendStatLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>

            {/* Content */}
            <Animated.View style={{
              opacity: contentAnim,
              transform: [{ translateY: contentAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
            }}>

              {/* Highlights */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Highlights</Text>
                <View style={s.highlightRow}>
                  <View style={[s.highlightCard, { borderTopColor: colors.success }]}>
                    <Text style={s.highlightEmoji}>🏆</Text>
                    <Text style={s.highlightMeta}>Best Day</Text>
                    <Text style={s.highlightDate}>{report.bestDay.date}</Text>
                    <Text style={[s.highlightScore, { color: colors.success }]}>
                      +{report.bestDay.score}
                    </Text>
                  </View>
                  <View style={[s.highlightCard, { borderTopColor: colors.danger }]}>
                    <Text style={s.highlightEmoji}>📉</Text>
                    <Text style={s.highlightMeta}>Worst Day</Text>
                    <Text style={s.highlightDate}>{report.worstDay.date}</Text>
                    <Text style={[s.highlightScore, { color: colors.danger }]}>
                      {report.worstDay.score}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Habit Breakdown */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Habit Breakdown</Text>
                <View style={s.breakdownCard}>
                  {report.habitBreakdown.map((habit, index) => {
                    const isPositive = habit.totalScore >= 0;
                    const isLast = index === report.habitBreakdown.length - 1;
                    const pct = Math.min(Math.abs(habit.totalScore) / Math.max(...report.habitBreakdown.map(h => Math.abs(h.totalScore)), 1), 1);
                    return (
                      <View key={index}>
                        <View style={s.habitRow}>
                          <View style={[s.habitDot, { backgroundColor: isPositive ? colors.success : colors.danger }]} />
                          <View style={s.habitLeft}>
                            <Text style={s.habitName}>{habit.name}</Text>
                            <View style={s.habitBarBg}>
                              <Animated.View style={[s.habitBarFill, {
                                width: `${pct * 100}%`,
                                backgroundColor: isPositive ? colors.success : colors.danger,
                              }]} />
                            </View>
                          </View>
                          <View style={s.habitRight}>
                            <Text style={[s.habitScore, { color: isPositive ? colors.success : colors.danger }]}>
                              {habit.totalScore > 0 ? `+${habit.totalScore}` : habit.totalScore}
                            </Text>
                            <Text style={s.habitCount}>{habit.count}×</Text>
                          </View>
                        </View>
                        {!isLast && <View style={[s.divider, { backgroundColor: colors.border }]} />}
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* Message */}
              <View style={s.section}>
                <Text style={s.sectionTitle}>Weekly Insight</Text>
                <View style={[s.messageCard, { borderLeftColor: trend.color }]}>
                  <Text style={{ fontSize: 28, marginBottom: 10 }}>{trend.emoji}</Text>
                  <Text style={s.messageText}>{report.message}</Text>
                </View>
              </View>

            </Animated.View>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 22,
    paddingTop: 20, paddingBottom: 8,
  },
  headerTitle: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.6 },
  headerSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 3, fontWeight: '500' },
  refreshBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.card, borderWidth: 1,
    borderColor: colors.border, justifyContent: 'center', alignItems: 'center',
  },
  loadingBox: { alignItems: 'center', paddingTop: 120, gap: 16 },
  loadingText: { color: colors.textSecondary, fontSize: 14, fontWeight: '500' },
  emptyBox: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 22, fontWeight: '900', color: colors.textSecondary },
  emptySubtitle: {
    fontSize: 14, color: colors.textSecondary, textAlign: 'center',
    marginTop: 10, lineHeight: 22, opacity: 0.6,
  },
  trendCard: {
    margin: 20, backgroundColor: colors.card,
    borderRadius: 26, padding: 28, alignItems: 'center',
    borderWidth: 1.5, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07, shadowRadius: 16, elevation: 4,
  },
  trendIconBg: {
    width: 90, height: 90, borderRadius: 45,
    justifyContent: 'center', alignItems: 'center', marginBottom: 16,
  },
  trendLabel: { fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  trendSub: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 24 },
  trendStatsRow: {
    flexDirection: 'row', width: '100%',
    borderRadius: 18, overflow: 'hidden',
  },
  trendStatItem: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  trendStatValue: { fontSize: 20, fontWeight: '900' },
  trendStatLabel: {
    fontSize: 10, color: colors.textSecondary,
    fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 3,
  },
  section: { paddingHorizontal: 20, marginBottom: 22 },
  sectionTitle: {
    fontSize: 12, fontWeight: '800',
    color: colors.textSecondary, textTransform: 'uppercase',
    letterSpacing: 1.5, marginBottom: 14,
  },
  highlightRow: { flexDirection: 'row', gap: 12 },
  highlightCard: {
    flex: 1, backgroundColor: colors.card, borderRadius: 20,
    padding: 18, alignItems: 'center', borderWidth: 1,
    borderColor: colors.border, borderTopWidth: 3, gap: 4,
  },
  highlightEmoji: { fontSize: 30, marginBottom: 4 },
  highlightMeta: {
    fontSize: 10, color: colors.textSecondary,
    fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8,
  },
  highlightDate: { fontSize: 11, color: colors.textSecondary },
  highlightScore: { fontSize: 28, fontWeight: '900', marginTop: 4 },
  breakdownCard: {
    backgroundColor: colors.card, borderRadius: 20,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  habitRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  habitDot: { width: 8, height: 8, borderRadius: 4, marginTop: -8 },
  habitLeft: { flex: 1 },
  habitName: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 6 },
  habitBarBg: {
    height: 4, backgroundColor: colors.surface,
    borderRadius: 2, overflow: 'hidden',
  },
  habitBarFill: { height: 4, borderRadius: 2 },
  habitRight: { alignItems: 'flex-end' },
  habitScore: { fontSize: 17, fontWeight: '900' },
  habitCount: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', marginTop: 2 },
  divider: { height: 1, marginLeft: 36 },
  messageCard: {
    backgroundColor: colors.card, borderRadius: 20,
    padding: 22, borderWidth: 1, borderColor: colors.border,
    borderLeftWidth: 4,
  },
  messageText: {
    fontSize: 15, color: colors.textSecondary,
    lineHeight: 24, fontStyle: 'italic', fontWeight: '500',
  },
});