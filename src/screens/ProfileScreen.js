import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { auth } from '../firebase/config';
import { logout, deleteUserAccount } from '../services/authService';
import { getProfileStats } from '../services/profileService';
import { getEarnedAchievements, ALL_ACHIEVEMENTS } from '../services/achievementService';
import { getStreakData, getStreakEmoji } from '../services/streakService';

const { width } = Dimensions.get('window');
const CELL_SIZE = Math.floor((width - 40 - 48) / 30);


export default function ProfileScreen({ navigation }) {
  const { colors, isDark, theme, setTheme } = useTheme();
  const [stats, setStats] = useState(null);
  const [earnedAchievements, setEarnedAchievements] = useState([]);
  const [loading, setLoading] = useState(true);

  const userEmail = auth.currentUser?.email || '';
  const userName = userEmail.split('@')[0];
  const userInitial = userName[0]?.toUpperCase() || 'U';

  const [streakData, setStreakData] = useState({ currentStreak: 0, longestStreak: 0, recoveryMessage: '' });
  useEffect(() => { loadProfile(); }, []);

  async function loadProfile() {
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    const [profileStats, earned] = await Promise.all([
      getProfileStats(userId),
      getEarnedAchievements(userId),
    ]);
    setStats(profileStats);
    const streak = await getStreakData(userId);
setStreakData(streak);
    setEarnedAchievements(earned.map(a => a.id));
    setLoading(false);
  }

  async function handleLogout() {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive',
        onPress: async () => { await logout(); }
      },
    ]);
  }

async function handleDeleteAccount() {
  Alert.alert(
    'Delete Account',
    'This permanently deletes your account and all data. This cannot be undone.',
    [
      {
        text: 'Cancel',
        style: 'cancel',
      },
      {
        text: 'Delete Forever',
        style: 'destructive',
        onPress: async () => {
          const result = await deleteUserAccount();

          if (!result.success) {
            Alert.alert(
              'Error',
              result.message ||
                'Could not delete account.'
            );
          }
        },
      },
    ]
  );
}

  function getCalendarColor(score) {
    if (score > 20) return colors.success;
    if (score > 0) return colors.success + '88';
    if (score < 0) return colors.danger;
    return colors.surface;
  }

  function getMostImprovingHabit() {
    if (!stats?.habitScores) return null;
    const entries = Object.entries(stats.habitScores).filter(([, v]) => v > 0);
    if (entries.length === 0) return null;
    return entries.sort((a, b) => b[1] - a[1])[0];
  }

  function getLifeRank() {
    const score = stats?.totalScore || 0;
    if (score >= 5000) return { rank: 'Legend', color: '#FFD700', icon: '👑' };
    if (score >= 2000) return { rank: 'Master', color: '#9C27B0', icon: '💎' };
    if (score >= 1000) return { rank: 'Diamond', color: '#00BCD4', icon: '💠' };
    if (score >= 500) return { rank: 'Platinum', color: '#90A4AE', icon: '⚡' };
    if (score >= 200) return { rank: 'Gold', color: '#FFC107', icon: '🥇' };
    if (score >= 50) return { rank: 'Silver', color: '#9E9E9E', icon: '🥈' };
    return { rank: 'Bronze', color: '#CD7F32', icon: '🥉' };
  }

  const mostImproving = getMostImprovingHabit();
  const earnedCount = earnedAchievements.length;
  const lifeRank = getLifeRank();
  const s = makeStyles(colors);

  return (
    <SafeAreaView style={s.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Profile Header */}
        <View style={s.profileHeader}>
          <View style={s.avatarWrapper}>
            <View style={s.avatarOuter}>
              <View style={s.avatarInner}>
                <Text style={s.avatarText}>{userInitial}</Text>
              </View>
            </View>
            {stats?.currentStreak > 0 && (
              <View style={s.streakBadge}>
                <Text style={{ fontSize: 14 }}>
                  {getStreakEmoji(streakData.currentStreak)}
                </Text>
              </View>
            )}
          </View>
          <Text style={s.userName}>{userName}</Text>
          <Text style={s.userEmail}>{userEmail}</Text>

          {/* Life Rank Badge */}
          <View style={[s.rankBadge, { borderColor: lifeRank.color + '66' }]}>
            <Text style={s.rankIcon}>{lifeRank.icon}</Text>
            <Text style={[s.rankText, { color: lifeRank.color }]}>{lifeRank.rank}</Text>
          </View>


          {/* Streak */}
          <View style={s.streakRow}>
        {streakData.longestStreak > 0 && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <View style={[s.streakRow, { flex: 1, justifyContent: 'center' }]}>
      <Text style={s.streakNumber}>{streakData.longestStreak}</Text>
      <Text style={s.streakLabel}> best streak</Text>
    </View>
    <View style={[s.streakRow, { flex: 1, justifyContent: 'center' }]}>
      <Text style={s.streakNumber}>{streakData.totalActiveDays || 0}</Text>
      <Text style={s.streakLabel}> active days</Text>
    </View>
  </View>
)}

{streakData.recoveryMessage ? (
  <View style={{
    marginTop: 10, paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: colors.card, borderRadius: 14,
    borderWidth: 1, borderColor: colors.border,
    borderLeftWidth: 3, borderLeftColor: colors.primary,
  }}>
    <Text style={{ fontSize: 12, color: colors.textSecondary, fontStyle: 'italic', textAlign: 'center' }}>
      {streakData.recoveryMessage}
    </Text>
  </View>
) : null}
<Text style={s.streakNumber}>{streakData?.currentStreak || 0}</Text>
<Text style={s.streakLabel}> day streak</Text>
          </View>
        </View>

        {/* Stats Grid */}
        <View style={s.statsGrid}>
          {[
            { icon: 'flash-outline', color: '#FFD700', value: stats?.totalLogs || 0, label: 'Total Logs' },
            { icon: 'calendar-outline', color: colors.primary, value: stats?.activeDays || 0, label: 'Days Active' },
            { icon: 'trending-up-outline', color: colors.success, value: stats?.totalScore || 0, label: 'Total Score', prefix: stats?.totalScore > 0 ? '+' : '' },
            { icon: 'list-outline', color: colors.warning, value: stats?.totalHabits || 0, label: 'Habits' },
          ].map((item, i) => (
            <View key={i} style={s.statCard}>
              <Ionicons name={item.icon} size={20} color={item.color} />
              <Text style={s.statValue}>{item.prefix || ''}{item.value}</Text>
              <Text style={s.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Activity Calendar */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Activity — Last 30 Days</Text>
          <View style={s.calendarGrid}>
            {stats?.calendar && Object.entries(stats.calendar).map(([date, score]) => (
              <View
                key={date}
                style={[s.calendarCell, { backgroundColor: getCalendarColor(score) }]}
              />
            ))}
          </View>
          <View style={s.calendarLegend}>
            {[
              { color: colors.success, label: 'Positive' },
              { color: colors.danger, label: 'Negative' },
              { color: colors.surface, label: 'No activity' },
            ].map((item, i) => (
              <View key={i} style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: item.color }]} />
                <Text style={s.legendText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Most Improving Habit */}
        {mostImproving && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Most Improving Habit</Text>
            <View style={s.improvingCard}>
              <View style={s.improvingLeft}>
                <Text style={s.improvingIcon}>📈</Text>
                <View>
                  <Text style={s.improvingName}>{mostImproving[0]}</Text>
                  <Text style={s.improvingSubtitle}>Highest score contribution</Text>
                </View>
              </View>
              <Text style={s.improvingScore}>+{mostImproving[1]}</Text>
            </View>
          </View>
        )}

        {/* Achievements Row */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>Achievements</Text>
            <Text style={[s.sectionBadge, { color: colors.primary }]}>
              {earnedCount}/{ALL_ACHIEVEMENTS.length}
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 10, paddingRight: 4 }}
          >
            {ALL_ACHIEVEMENTS.map(achievement => {
              const earned = earnedAchievements.includes(achievement.id);
              const rarityColor =
                achievement.rarity === 'legendary' ? '#FFD700' :
                achievement.rarity === 'rare' ? '#6C63FF' :
                achievement.rarity === 'uncommon' ? '#4CAF50' : '#888';
              return (
                <View
                  key={achievement.id}
                  style={[
                    s.badgeCard,
                    earned && { borderColor: rarityColor + '66' },
                    !earned && { opacity: 0.25 }
                  ]}
                >
                  <Text style={{ fontSize: 24 }}>
                    {earned ? achievement.icon : '🔒'}
                  </Text>
                  <Text style={[s.badgeTitle, !earned && { color: colors.textSecondary }]}>
                    {achievement.title}
                  </Text>
                  {earned && (
                    <Text style={[s.badgeRarity, { color: rarityColor }]}>
                      {achievement.rarity}
                    </Text>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </View>
        
{/* Appearance */}
<View style={s.section}>
  <Text style={s.sectionTitle}>Appearance</Text>

  <View style={s.settingsCard}>
    {[
      { value: 'light', label: 'Light', icon: 'sunny-outline' },
      { value: 'dark', label: 'Dark', icon: 'moon-outline' },
      { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
    ].map((opt, i, arr) => (
      <View key={opt.value}>
        <TouchableOpacity
          style={s.row}
          onPress={() => setTheme(opt.value)}
        >
          <View
            style={[
              s.iconCircle,
              { backgroundColor: colors.primary + '22' },
            ]}
          >
            <Ionicons
              name={opt.icon}
              size={16}
              color={colors.primary}
            />
          </View>

          <Text style={s.rowLabel}>
            {opt.label}
          </Text>

          <View
            style={[
              s.radio,
              theme === opt.value && {
                borderColor: colors.primary,
              },
            ]}
          >
            {theme === opt.value && (
              <View
                style={[
                  s.radioDot,
                  {
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            )}
          </View>
        </TouchableOpacity>

        {i < arr.length - 1 && (
          <View
            style={[
              s.divider,
              { backgroundColor: colors.border },
            ]}
          />
        )}
      </View>
    ))}
  </View>
</View>

{/* Preferences */}
<View style={s.section}>
  <Text style={s.sectionTitle}>Preferences</Text>

  <View style={s.settingsCard}>

    <TouchableOpacity
      style={s.row}
      onPress={() =>
        Alert.alert(
          'Reminders',
          'Manage individual habit reminders from the Habits tab.'
        )
      }
    >
      <View
        style={[
          s.iconCircle,
          { backgroundColor: colors.primary + '22' },
        ]}
      >
        <Ionicons
          name="notifications-outline"
          size={16}
          color={colors.primary}
        />
      </View>

      <Text style={s.rowLabel}>
        Notifications
      </Text>

      <Ionicons
        name="chevron-forward"
        size={14}
        color={colors.textSecondary}
      />
    </TouchableOpacity>

    <View
      style={[
        s.divider,
        { backgroundColor: colors.border },
      ]}
    />

    <TouchableOpacity
      style={s.row}
      onPress={() =>
        Alert.alert(
          'Privacy Policy',
          'Will open in browser once published.'
        )
      }
    >
      <View
        style={[
          s.iconCircle,
          { backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name="shield-outline"
          size={16}
          color={colors.textSecondary}
        />
      </View>

      <Text style={s.rowLabel}>
        Privacy Policy
      </Text>

      <Ionicons
        name="chevron-forward"
        size={14}
        color={colors.textSecondary}
      />
    </TouchableOpacity>

    <View
      style={[
        s.divider,
        { backgroundColor: colors.border },
      ]}
    />

    <TouchableOpacity
      style={s.row}
      onPress={() =>
        Alert.alert(
          'Terms of Service',
          'Will open in browser once published.'
        )
      }
    >
      <View
        style={[
          s.iconCircle,
          { backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name="document-text-outline"
          size={16}
          color={colors.textSecondary}
        />
      </View>

      <Text style={s.rowLabel}>
        Terms of Service
      </Text>

      <Ionicons
        name="chevron-forward"
        size={14}
        color={colors.textSecondary}
      />
    </TouchableOpacity>

  </View>
</View>

{/* About */}
<View style={s.section}>
  <Text style={s.sectionTitle}>About</Text>

  <View style={s.settingsCard}>

    <TouchableOpacity
      style={s.row}
      onPress={() =>
        Alert.alert(
          'Rate QuitX',
          'Opens Play Store once published.'
        )
      }
    >
      <View
        style={[
          s.iconCircle,
          { backgroundColor: '#FFD70022' },
        ]}
      >
        <Ionicons
          name="star-outline"
          size={16}
          color="#FFD700"
        />
      </View>

      <Text style={s.rowLabel}>
        Rate QuitX
      </Text>

      <Ionicons
        name="chevron-forward"
        size={14}
        color={colors.textSecondary}
      />
    </TouchableOpacity>

    <View
      style={[
        s.divider,
        { backgroundColor: colors.border },
      ]}
    />

    <View style={s.row}>
      <View
        style={[
          s.iconCircle,
          { backgroundColor: colors.surface },
        ]}
      >
        <Ionicons
          name="information-circle-outline"
          size={16}
          color={colors.textSecondary}
        />
      </View>

      <Text style={s.rowLabel}>
        App Version
      </Text>

      <Text style={s.rowValue}>
        1.0.0
      </Text>
    </View>

  </View>
</View>


        <Text style={s.footerText}>Made with ❤️ — QuitX v1.0.0</Text>
        <View style={{ height: 32 }} />


      </ScrollView>
    </SafeAreaView>

    
  );
}



const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  avatarWrapper: { position: 'relative', marginBottom: 16 },
  avatarOuter: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarInner: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: colors.card,
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: colors.primary },
  streakBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.background,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: colors.border,
  },
  rankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: colors.card,
  },
  rankIcon: { fontSize: 16 },
  rankText: { fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  userName: { fontSize: 22, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  userEmail: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  streakRow: {
    flexDirection: 'row', alignItems: 'baseline',
    marginTop: 12, backgroundColor: colors.card,
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1, borderColor: colors.border,
  },
  streakNumber: {
     fontSize: 22, fontWeight: '900', color: '#FFD700'
     },
  streakLabel: {
     fontSize: 14, color: colors.textSecondary, fontWeight: '500'
     },
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 20, gap: 10, marginBottom: 8,
  },
  statCard: {
    width: (width - 50) / 2, backgroundColor: colors.card,
    borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border, gap: 6,
  },
  statValue: { fontSize: 26, fontWeight: '800', color: colors.text },
  statLabel: {
    fontSize: 11, color: colors.textSecondary,
    fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5,
  },
  section: { paddingHorizontal: 20, marginTop: 24 },
  sectionTitle: {
    fontSize: 13, fontWeight: '700',
    color: colors.textSecondary, textTransform: 'uppercase',
    letterSpacing: 1, marginBottom: 12,
  },
  sectionRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  sectionBadge: { fontSize: 12, fontWeight: '700' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  calendarCell: { width: CELL_SIZE, height: CELL_SIZE, borderRadius: 3 },
  calendarLegend: { flexDirection: 'row', gap: 16, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 2 },
  legendText: { fontSize: 11, color: colors.textSecondary },
  improvingCard: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.border,
  },
  improvingLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  improvingIcon: { fontSize: 28 },
  improvingName: { fontSize: 16, fontWeight: '700', color: colors.text },
  improvingSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  improvingScore: { fontSize: 22, fontWeight: '800', color: colors.success },
  badgeCard: {
    width: 80, backgroundColor: colors.card,
    borderRadius: 12, padding: 10,
    alignItems: 'center', borderWidth: 1,
    borderColor: colors.border, gap: 4,
  },
  badgeTitle: {
    fontSize: 9, fontWeight: '700',
    color: colors.text, textAlign: 'center',
  },
  badgeRarity: {
    fontSize: 8, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  settingsCard: {
    backgroundColor: colors.card, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 14, gap: 12,
  },
  settingsIcon: {
    width: 32, height: 32, borderRadius: 8,
    justifyContent: 'center', alignItems: 'center',
  },
  settingsLabel: { flex: 1, fontSize: 15, color: colors.text, fontWeight: '500' },
  settingsValue: { fontSize: 13, color: colors.textSecondary },
  themeToggleRow: { flexDirection: 'row', gap: 6 },
  themeOption: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 8, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
  },
  themeOptionText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: 60 },
  row: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 16,
  paddingVertical: 14,
  gap: 12,
},

iconCircle: {
  width: 32,
  height: 32,
  borderRadius: 8,
  justifyContent: 'center',
  alignItems: 'center',
},

rowLabel: {
  flex: 1,
  fontSize: 15,
  color: colors.text,
  fontWeight: '500',
},

  logoutButton: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
    backgroundColor: colors.danger + '15',
    borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: colors.danger + '33',
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: colors.danger },
  footerText: {
    textAlign: 'center', fontSize: 12,
    color: colors.textSecondary, marginTop: 24, opacity: 0.4,
  },
  row: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 16,
  paddingVertical: 14,
  gap: 12,
},

iconCircle: {
  width: 32,
  height: 32,
  borderRadius: 8,
  justifyContent: 'center',
  alignItems: 'center',
},

rowLabel: {
  flex: 1,
  fontSize: 15,
  color: colors.text,
  fontWeight: '500',
},

rowValue: {
  fontSize: 13,
  color: colors.textSecondary,
},

radio: {
  width: 20,
  height: 20,
  borderRadius: 10,
  borderWidth: 2,
  borderColor: colors.border,
  justifyContent: 'center',
  alignItems: 'center',
},

radioDot: {
  width: 10,
  height: 10,
  borderRadius: 5,
},

deleteBtn: {
  alignItems: 'center',
  paddingVertical: 14,
  marginTop: 8,
},

deleteText: {
  fontSize: 13,
  color: colors.textSecondary,
  textDecorationLine: 'underline',
},
});