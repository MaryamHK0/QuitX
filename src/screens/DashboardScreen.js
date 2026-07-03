import { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, ToastAndroid, Animated,
  Dimensions, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { auth } from '../firebase/config';
import { getTodayHabits, logHabit, getTodayScore, getYesterdayScore } from '../services/habitService';
import { checkAndAwardAchievements, getEarnedAchievements, ALL_ACHIEVEMENTS } from '../services/achievementService';
import { seedDummyData } from '../services/dummyDataService';
import { getStreakData, getStreakEmoji } from '../services/streakService';

const { width } = Dimensions.get('window');

export default function DashboardScreen({ navigation }) {
  const { colors, isDark } = useTheme();
  const [todayScore, setTodayScore] = useState(0);
  const [yesterdayScore, setYesterdayScore] = useState(0);
  const [goodHabits, setGoodHabits] = useState([]);
  const [badHabits, setBadHabits] = useState([]);
  const [loggedHabits, setLoggedHabits] = useState({});
  const [greeting, setGreeting] = useState('');
  const [earnedAchievements, setEarnedAchievements] = useState([]);
  const [newAchievement, setNewAchievement] = useState(null);
  const [loggedCount, setLoggedCount] = useState(0);
  const [mostLogged, setMostLogged] = useState(null);
  const [bestHabit, setBestHabit] = useState(null);
  const [worstHabit, setWorstHabit] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [streakData, setStreakData] = useState({ currentStreak: 0, longestStreak: 0, isStreakBroken: false, recoveryMessage: '' });
  
  const achievementAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const insightAnim = useRef(new Animated.Value(0)).current;
  const listAnim = useRef(new Animated.Value(0)).current;
  const scoreScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setGreetingMessage();
    loadDashboardData();
    Animated.stagger(100, [
      Animated.spring(headerAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 9 }),
      Animated.spring(scoreAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 9 }),
      Animated.spring(statsAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 9 }),
      Animated.spring(insightAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 9 }),
      Animated.spring(listAnim, { toValue: 1, useNativeDriver: true, tension: 65, friction: 9 }),
    ]).start();
  }, []);

  function setGreetingMessage() {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 17) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }

  async function loadDashboardData() {
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    const habits = await getTodayHabits(userId);
    const good = habits.filter(h => h.type === 'good');
    const bad = habits.filter(h => h.type === 'bad');
    setGoodHabits(good);
    setBadHabits(bad);
    const allHabits = [...good, ...bad];
    if (allHabits.length > 0) {
      const best = [...good].sort((a, b) => b.score - a.score)[0] || null;
      const worst = [...bad].sort((a, b) => a.score - b.score)[0] || null;
      const mostL = allHabits.reduce((a, b) => Math.abs(a.score) > Math.abs(b.score) ? a : b);
      setBestHabit(best);
      setWorstHabit(worst);
      setMostLogged(mostL);
    }
    const score = await getTodayScore(userId);
    setTodayScore(score);
    const yesterday = await getYesterdayScore(userId);
    setYesterdayScore(yesterday);
    const streak = await getStreakData(userId);
setStreakData(streak);
    const newlyEarned = await checkAndAwardAchievements(userId);
    const allEarned = await getEarnedAchievements(userId);
    setEarnedAchievements(allEarned.map(a => a.id));
    if (newlyEarned.length > 0) {
      const achievement = ALL_ACHIEVEMENTS.find(a => a.id === newlyEarned[0]);
      setNewAchievement(achievement);
      Animated.spring(achievementAnim, { toValue: 1, useNativeDriver: true, tension: 60 }).start();
      setTimeout(() => {
        Animated.spring(achievementAnim, { toValue: 0, useNativeDriver: true })
          .start(() => setNewAchievement(null));
      }, 3500);
    }
  }

  async function handleLogHabit(habit) {
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    await logHabit(userId, habit);
    setTodayScore(prev => prev + habit.score);
    setLoggedCount(prev => prev + 1);
    setLoggedHabits(prev => ({ ...prev, [habit.id]: true }));
    Animated.sequence([
      Animated.spring(scoreScale, { toValue: 1.07, useNativeDriver: true, speed: 80 }),
      Animated.spring(scoreScale, { toValue: 1, useNativeDriver: true, speed: 80 }),
    ]).start();
    setTimeout(() => {
      setLoggedHabits(prev => ({ ...prev, [habit.id]: false }));
    }, 1500);
    ToastAndroid.show(`${habit.name} logged! ✅`, ToastAndroid.SHORT);
  }

  async function handleSeedData() {
    Alert.alert(
      'Load Test Data',
      'This will replace all your current data with 30 days of dummy data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Load Data',
          onPress: async () => {
            setSeeding(true);
            const userId = auth.currentUser?.uid;
            await seedDummyData(userId);
            await loadDashboardData();
            setSeeding(false);
            ToastAndroid.show('Test data loaded!', ToastAndroid.SHORT);
          },
        },
      ]
    );
  }

  function getTodayDate() {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric',
    });
  }

  function getScoreColor(score) {
    if (score > 0) return colors.success;
    if (score < 0) return colors.danger;
    return colors.textSecondary;
  }

  function getComparisonData() {
    if (yesterdayScore === 0 && todayScore === 0) return null;
    if (yesterdayScore === 0) return { text: 'First activity recorded!', positive: true, percent: null };
    const diff = todayScore - yesterdayScore;
    const percent = Math.abs(Math.round((diff / Math.abs(yesterdayScore)) * 100));
    if (diff > 0) return { text: 'better than yesterday', positive: true, percent };
    if (diff < 0) return { text: 'lower than yesterday', positive: false, percent };
    return { text: 'Same as yesterday', positive: null, percent: 0 };
  }

  function getMotivationalSubtitle() {
    if (todayScore > 50) return 'Outstanding day! 🔥';
    if (todayScore > 20) return 'Great progress today!';
    if (todayScore > 0) return 'Good start, keep going!';
    if (todayScore < 0) return 'You can turn it around 💪';
    return 'Start logging your habits';
  }

  const comparison = getComparisonData();
  const s = makeStyles(colors);

  return (
    <SafeAreaView style={s.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>

        {/* Header */}
        <Animated.View style={[s.header, {
          opacity: headerAnim,
          transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-28, 0] }) }],
        }]}>
          <View>
            <Text style={s.greeting}>{greeting} 👋</Text>
            <Text style={s.date}>{getTodayDate()}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              onPress={handleSeedData}
              style={{
                padding: 8, backgroundColor: colors.surface,
                borderRadius: 10, borderWidth: 1, borderColor: colors.border,
              }}
            >
              {seeding ? (
                <Text style={{ fontSize: 10, color: colors.textSecondary }}>...</Text>
              ) : (
                <Ionicons name="flask-outline" size={18} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
            <View style={s.avatar}>
              <Text style={s.avatarText}>
                {auth.currentUser?.email?.[0]?.toUpperCase() || 'U'}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Score Card */}
        <Animated.View style={[s.scoreCard, {
          opacity: scoreAnim,
          transform: [
            { translateY: scoreAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) },
            { scale: Animated.multiply(
              scoreAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }),
              scoreScale
            )},
          ],
        }]}>
          <Text style={s.scoreLabel}>TODAY'S SCORE</Text>
          <Text style={[s.scoreValue, { color: getScoreColor(todayScore) }]}>
            {todayScore > 0 ? `+${todayScore}` : todayScore}
          </Text>
          <Text style={s.scoreSubtitle}>{getMotivationalSubtitle()}</Text>

          {comparison && (
            <View style={[s.comparisonBadge, {
              backgroundColor: comparison.positive === true
                ? colors.success + '18'
                : comparison.positive === false
                ? colors.danger + '18'
                : colors.textSecondary + '18',
            }]}>
              <Ionicons
                name={comparison.positive === true ? 'trending-up'
                  : comparison.positive === false ? 'trending-down' : 'remove'}
                size={13}
                color={comparison.positive === true ? colors.success
                  : comparison.positive === false ? colors.danger : colors.textSecondary}
              />
              {comparison.percent !== null && comparison.percent > 0 ? (
                <Text style={[s.comparisonText, {
                  color: comparison.positive === true ? colors.success
                    : comparison.positive === false ? colors.danger : colors.textSecondary,
                }]}>
                  <Text style={s.comparisonPercent}>{comparison.percent}%</Text>
                  {' '}{comparison.text}
                </Text>
              ) : (
                <Text style={[s.comparisonText, { color: colors.textSecondary }]}>
                  {comparison.text}
                </Text>
              )}
            </View>
          )}
        </Animated.View>

        {/* Stats Row */}
        <Animated.View style={[s.statsRow, {
          opacity: statsAnim,
          transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        }]}>
          <View style={s.statBox}>
            <Text style={s.statEmoji}>🧩</Text>
            <Text style={s.statNum}>{goodHabits.length + badHabits.length}</Text>
            <Text style={s.statLabel}>Habits</Text>
          </View>
          <View style={[s.statBox, s.statMid]}>
            <Text style={s.statEmoji}>✅</Text>
            <Text style={s.statNum}>{loggedCount}</Text>
            <Text style={s.statLabel}>Logged</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statEmoji}>{getStreakEmoji(streakData.currentStreak)}</Text>
            <Text style={s.statNum}>{streakData.currentStreak}</Text>
            <Text style={s.statLabel}>Day Streak</Text>
          </View>
        </Animated.View>

        {/* Insight Cards */}
        {(bestHabit || worstHabit || mostLogged) && (
          <Animated.View style={[s.insightSection, {
            opacity: insightAnim,
            transform: [{ translateY: insightAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          }]}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <Ionicons name="flash" size={14} color="#FFD700" />
                <Text style={s.sectionTitle}>Today's Insights</Text>
              </View>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.insightScroll}
            >
              {mostLogged && (
                <View style={[s.insightCard, { borderTopColor: colors.primary }]}>
                  <View style={[s.insightIconCircle, { backgroundColor: colors.primary + '18' }]}>
                    <Text style={s.insightEmoji}>📈</Text>
                  </View>
                  <Text style={s.insightCardLabel}>Most Impactful</Text>
                  <Text style={s.insightCardName} numberOfLines={1}>{mostLogged.name}</Text>
                  <Text style={[s.insightCardValue, { color: colors.primary }]}>
                    {Math.abs(mostLogged.score)} pts
                  </Text>
                </View>
              )}

              {bestHabit && (
                <View style={[s.insightCard, { borderTopColor: colors.success }]}>
                  <View style={[s.insightIconCircle, { backgroundColor: colors.success + '18' }]}>
                    <Text style={s.insightEmoji}>⭐</Text>
                  </View>
                  <Text style={s.insightCardLabel}>Best Habit</Text>
                  <Text style={s.insightCardName} numberOfLines={1}>{bestHabit.name}</Text>
                  <Text style={[s.insightCardValue, { color: colors.success }]}>
                    +{bestHabit.score} pts
                  </Text>
                </View>
              )}

              {worstHabit && (
                <View style={[s.insightCard, { borderTopColor: colors.danger }]}>
                  <View style={[s.insightIconCircle, { backgroundColor: colors.danger + '18' }]}>
                    <Text style={s.insightEmoji}>⚠️</Text>
                  </View>
                  <Text style={s.insightCardLabel}>Watch Out</Text>
                  <Text style={s.insightCardName} numberOfLines={1}>{worstHabit.name}</Text>
                  <Text style={[s.insightCardValue, { color: colors.danger }]}>
                    {worstHabit.score} pts
                  </Text>
                </View>
              )}

              {comparison && (
                <View style={[s.insightCard, {
                  borderTopColor: comparison.positive === true ? colors.success
                    : comparison.positive === false ? colors.danger : colors.textSecondary,
                }]}>
                  <View style={[s.insightIconCircle, {
                    backgroundColor: comparison.positive === true
                      ? colors.success + '18'
                      : comparison.positive === false
                      ? colors.danger + '18'
                      : colors.textSecondary + '18',
                  }]}>
                    <Text style={s.insightEmoji}>
                      {comparison.positive === true ? '🚀' : comparison.positive === false ? '📉' : '➡️'}
                    </Text>
                  </View>
                  <Text style={s.insightCardLabel}>vs Yesterday</Text>
                  <Text style={s.insightCardName}>
                    {comparison.percent !== null && comparison.percent > 0 ? `${comparison.percent}%` : 'Same'}
                  </Text>
                  <Text style={[s.insightCardValue, {
                    color: comparison.positive === true ? colors.success
                      : comparison.positive === false ? colors.danger : colors.textSecondary,
                  }]}>
                    {comparison.positive === true ? 'Better' : comparison.positive === false ? 'Lower' : 'Stable'}
                  </Text>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        )}

        {/* Good Habits */}
        <Animated.View style={{
          opacity: listAnim,
          transform: [{ translateY: listAnim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
        }}>
          {goodHabits.length > 0 && (
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <View style={s.sectionTitleRow}>
                  <View style={[s.dot, { backgroundColor: colors.success }]} />
                  <Text style={s.sectionTitle}>Good Habits</Text>
                </View>
                <View style={[s.countPill, { backgroundColor: colors.success + '20' }]}>
                  <Text style={[s.countPillText, { color: colors.success }]}>{goodHabits.length}</Text>
                </View>
              </View>
              {goodHabits.map((habit, index) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  isLogged={loggedHabits[habit.id]}
                  onLog={() => handleLogHabit(habit)}
                  colors={colors}
                  delay={index * 60}
                />
              ))}
            </View>
          )}

          {/* Bad Habits */}
          {badHabits.length > 0 && (
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <View style={s.sectionTitleRow}>
                  <View style={[s.dot, { backgroundColor: colors.danger }]} />
                  <Text style={s.sectionTitle}>Bad Habits</Text>
                </View>
                <View style={[s.countPill, { backgroundColor: colors.danger + '20' }]}>
                  <Text style={[s.countPillText, { color: colors.danger }]}>{badHabits.length}</Text>
                </View>
              </View>
              {badHabits.map((habit, index) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  isLogged={loggedHabits[habit.id]}
                  onLog={() => handleLogHabit(habit)}
                  colors={colors}
                  delay={index * 60}
                />
              ))}
            </View>
          )}

          {/* Empty State */}
          {goodHabits.length === 0 && badHabits.length === 0 && (
            <View style={s.emptyState}>
              <Text style={s.emptyEmoji}>🌱</Text>
              <Text style={s.emptyTitle}>No habits yet</Text>
              <Text style={s.emptySubtitle}>
                Go to the Habits tab to add your first habit
              </Text>
            </View>
          )}

          {/* Achievements */}
          {earnedAchievements.length > 0 && (
            <View style={s.section}>
              <View style={s.sectionHeader}>
                <View style={s.sectionTitleRow}>
                  <Ionicons name="trophy" size={13} color="#FFD700" />
                  <Text style={s.sectionTitle}>Achievements</Text>
                </View>
                <Text style={[s.countPillText, { color: colors.textSecondary }]}>
                  {earnedAchievements.length}/{ALL_ACHIEVEMENTS.length}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 10, paddingRight: 20 }}
              >
                {ALL_ACHIEVEMENTS.map(achievement => {
                  const earned = earnedAchievements.includes(achievement.id);
                  return (
                    <View
                      key={achievement.id}
                      style={[
                        s.badgeCard,
                        earned && { borderColor: colors.primary + '55' },
                        !earned && { opacity: 0.28 },
                      ]}
                    >
                      <Text style={{ fontSize: 26 }}>
                        {earned ? achievement.icon : '🔒'}
                      </Text>
                      <Text style={[s.badgeTitle, !earned && { color: colors.textSecondary }]}>
                        {achievement.title}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </Animated.View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Achievement Popup */}
      {newAchievement && (
        <Animated.View style={[s.popup, {
          opacity: achievementAnim,
          transform: [
            { translateY: achievementAnim.interpolate({ inputRange: [0, 1], outputRange: [120, 0] }) },
            { scale: achievementAnim.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.8, 1.04, 1] }) },
          ],
        }]}>
          <Text style={{ fontSize: 38 }}>{newAchievement.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.popupLabel}>Achievement Unlocked!</Text>
            <Text style={s.popupName}>{newAchievement.title}</Text>
            <Text style={s.popupDesc}>{newAchievement.description}</Text>
          </View>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

function HabitCard({ habit, isLogged, onLog, colors, delay = 0 }) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;
  const isPositive = habit.score > 0;
  const accentColor = isPositive ? colors.success : colors.danger;

  useEffect(() => {
    setTimeout(() => {
      Animated.spring(mountAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 9 }).start();
    }, delay);
  }, []);

  useEffect(() => {
    Animated.spring(checkAnim, { toValue: isLogged ? 1 : 0, useNativeDriver: true, tension: 80 }).start();
  }, [isLogged]);

  function handlePress() {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true, speed: 80 }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 80 }),
    ]).start();
    onLog();
  }

  return (
    <Animated.View style={{
      opacity: mountAnim,
      transform: [
        { scale: scaleAnim },
        { translateX: mountAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) },
      ],
    }}>
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: 18,
        marginBottom: 10, borderWidth: 1,
        borderColor: isLogged ? accentColor + '55' : colors.border,
        overflow: 'hidden',
      }}>
        <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: accentColor }} />
        <View style={{ flex: 1, paddingVertical: 16, paddingHorizontal: 14 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 }}>
            {habit.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: accentColor + '18' }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: accentColor }}>
                {isPositive ? `+${habit.score}` : habit.score} pts
              </Text>
            </View>
            {isLogged && (
              <Text style={{ fontSize: 11, color: colors.textSecondary, fontWeight: '500' }}>logged ✓</Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          style={{
            width: 42, height: 42, borderRadius: 21,
            borderWidth: isLogged ? 0 : 2, borderColor: accentColor,
            backgroundColor: isLogged ? accentColor : 'transparent',
            justifyContent: 'center', alignItems: 'center', marginRight: 14,
          }}
          onPress={handlePress}
          activeOpacity={0.7}
        >
          <Animated.View style={{
            transform: [{ scale: checkAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.4, 1] }) }],
          }}>
            <Ionicons
              name={isLogged ? 'checkmark' : 'add'}
              size={isLogged ? 18 : 22}
              color={isLogged ? '#fff' : accentColor}
            />
          </Animated.View>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 24 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 22,
    paddingTop: 20, paddingBottom: 16,
  },
  greeting: { fontSize: 23, fontWeight: '900', color: colors.text, letterSpacing: -0.4 },
  date: { fontSize: 12, color: colors.textSecondary, marginTop: 3, fontWeight: '500' },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 2.5, borderColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: colors.primary, fontWeight: '900', fontSize: 17 },
  scoreCard: {
    marginHorizontal: 20, marginBottom: 14,
    backgroundColor: colors.card, borderRadius: 26,
    paddingVertical: 28, paddingHorizontal: 24,
    alignItems: 'center', borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07, shadowRadius: 16, elevation: 4,
  },
  scoreLabel: { fontSize: 10, color: colors.textSecondary, letterSpacing: 3, fontWeight: '800', marginBottom: 10 },
  scoreValue: { fontSize: 80, fontWeight: '900', letterSpacing: -4, lineHeight: 86 },
  scoreSubtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 10, fontWeight: '500' },
  comparisonBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 16, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 24,
  },
  comparisonText: { fontSize: 12, fontWeight: '600' },
  comparisonPercent: { fontSize: 14, fontWeight: '900' },
  statsRow: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 18,
    backgroundColor: colors.card, borderRadius: 20,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  statBox: { flex: 1, alignItems: 'center', paddingVertical: 15, gap: 2 },
  statMid: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  statEmoji: { fontSize: 20, marginBottom: 2 },
  statNum: { fontSize: 21, fontWeight: '900', color: colors.text },
  statLabel: { fontSize: 9, color: colors.textSecondary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  insightSection: { marginBottom: 8 },
  insightScroll: { paddingHorizontal: 20, gap: 12, paddingRight: 20 },
  insightCard: {
    width: 130, backgroundColor: colors.card,
    borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: colors.border,
    borderTopWidth: 3, gap: 6,
  },
  insightIconCircle: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  insightEmoji: { fontSize: 22 },
  insightCardLabel: { fontSize: 10, color: colors.textSecondary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  insightCardName: { fontSize: 14, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  insightCardValue: { fontSize: 16, fontWeight: '900' },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1.2 },
  countPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  countPillText: { fontSize: 11, fontWeight: '800' },
  emptyState: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.textSecondary },
  emptySubtitle: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22, opacity: 0.6 },
  badgeCard: {
    width: 90, backgroundColor: colors.card,
    borderRadius: 16, padding: 14, alignItems: 'center',
    borderWidth: 1, borderColor: colors.border, gap: 7,
  },
  badgeTitle: { fontSize: 9, fontWeight: '800', color: colors.text, textAlign: 'center', letterSpacing: 0.2 },
  popup: {
    position: 'absolute', bottom: 24, left: 20, right: 20,
    backgroundColor: colors.card, borderRadius: 22,
    padding: 20, flexDirection: 'row', alignItems: 'center',
    gap: 16, borderWidth: 1.5, borderColor: colors.primary,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 20, elevation: 12, zIndex: 999,
  },
  popupLabel: { fontSize: 10, color: colors.primary, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.5 },
  popupName: { fontSize: 17, color: colors.text, fontWeight: '900', marginTop: 2 },
  popupDesc: { fontSize: 11, color: colors.textSecondary, marginTop: 3 },
});