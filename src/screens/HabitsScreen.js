import { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, TextInput, Modal, Alert, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { auth } from '../firebase/config';
import { getUserHabits, addHabit, deleteHabit } from '../services/habitService';
import {
  requestNotificationPermission, scheduleDailyReminder,
  cancelReminderForHabit, sendTestNotification,
} from '../services/notificationService';

export default function HabitsScreen() {
  const { colors, isDark } = useTheme();
  const [goodHabits, setGoodHabits] = useState([]);
  const [badHabits, setBadHabits] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [reminderModalVisible, setReminderModalVisible] = useState(false);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [habitName, setHabitName] = useState('');
  const [habitScore, setHabitScore] = useState('');
  const [habitType, setHabitType] = useState('good');
  const [reminderHour, setReminderHour] = useState('08');
  const [reminderMinute, setReminderMinute] = useState('00');
  const [loading, setLoading] = useState(false);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const goodAnim = useRef(new Animated.Value(0)).current;
  const badAnim = useRef(new Animated.Value(0)).current;
  const modalSlide = useRef(new Animated.Value(400)).current;
  const modalFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadHabits();
    requestNotificationPermission();
    Animated.stagger(100, [
      Animated.spring(headerAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }),
      Animated.spring(goodAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }),
      Animated.spring(badAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }),
    ]).start();
  }, []);

  function openModal(type) {
    setHabitType(type);
    setModalVisible(true);
    modalSlide.setValue(400);
    modalFade.setValue(0);
    Animated.parallel([
      Animated.spring(modalSlide, { toValue: 0, useNativeDriver: true, tension: 65, friction: 10 }),
      Animated.timing(modalFade, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }

  function closeModal() {
    Animated.parallel([
      Animated.spring(modalSlide, { toValue: 400, useNativeDriver: true, tension: 80 }),
      Animated.timing(modalFade, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => {
      setModalVisible(false);
      setHabitName('');
      setHabitScore('');
    });
  }

  function openReminderModal(habit) {
    setSelectedHabit(habit);
    setReminderHour('08');
    setReminderMinute('00');
    setReminderModalVisible(true);
    modalSlide.setValue(400);
    modalFade.setValue(0);
    Animated.parallel([
      Animated.spring(modalSlide, { toValue: 0, useNativeDriver: true, tension: 65, friction: 10 }),
      Animated.timing(modalFade, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  }

  function closeReminderModal() {
    Animated.parallel([
      Animated.spring(modalSlide, { toValue: 400, useNativeDriver: true, tension: 80 }),
      Animated.timing(modalFade, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setReminderModalVisible(false));
  }

  async function loadHabits() {
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    const habits = await getUserHabits(userId);
    setGoodHabits(habits.filter(h => h.type === 'good'));
    setBadHabits(habits.filter(h => h.type === 'bad'));
  }

  async function handleAddHabit() {
    if (!habitName.trim()) {
      Alert.alert('Missing Name', 'Please enter a habit name.');
      return;
    }
    if (!habitScore || isNaN(habitScore) || Number(habitScore) <= 0) {
      Alert.alert('Invalid Score', 'Please enter a valid positive number.');
      return;
    }
    setLoading(true);
    const userId = auth.currentUser?.uid;
    const finalScore = habitType === 'good'
      ? Math.abs(Number(habitScore))
      : -Math.abs(Number(habitScore));
    const result = await addHabit(userId, {
      name: habitName.trim(), score: finalScore, type: habitType,
    });
    setLoading(false);
    if (result.success) {
      closeModal();
      loadHabits();
    } else {
      Alert.alert('Error', 'Could not add habit. Try again.');
    }
  }

  async function handleDeleteHabit(habit) {
    Alert.alert('Delete Habit', `Remove "${habit.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const userId = auth.currentUser?.uid;
          await cancelReminderForHabit(habit.name);
          await deleteHabit(userId, habit.id);
          loadHabits();
        },
      },
    ]);
  }

  async function handleSetReminder() {
    const hour = parseInt(reminderHour);
    const minute = parseInt(reminderMinute);
    if (isNaN(hour) || hour < 0 || hour > 23) {
      Alert.alert('Invalid Time', 'Hour must be between 0 and 23.'); return;
    }
    if (isNaN(minute) || minute < 0 || minute > 59) {
      Alert.alert('Invalid Time', 'Minute must be between 0 and 59.'); return;
    }
    await scheduleDailyReminder(hour, minute, selectedHabit.name);
    closeReminderModal();
    Alert.alert('✅ Reminder Set', `Daily reminder for "${selectedHabit.name}" at ${reminderHour}:${reminderMinute}`);
  }

  const totalHabits = goodHabits.length + badHabits.length;
  const s = makeStyles(colors);

  return (
    <SafeAreaView style={s.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.background}
      />
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── Header ── */}
        <Animated.View style={[s.header, {
          opacity: headerAnim,
          transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
        }]}>
          <View>
            <Text style={s.headerTitle}>My Habits</Text>
            <Text style={s.headerSubtitle}>
              {totalHabits === 0 ? 'No habits yet — add one below' : `${totalHabits} habit${totalHabits !== 1 ? 's' : ''} tracked`}
            </Text>
          </View>
          <TouchableOpacity
            style={s.notifBtn}
            onPress={() => sendTestNotification()}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={21} color={colors.primary} />
          </TouchableOpacity>
        </Animated.View>

        {/* ── Summary Row ── */}
        {totalHabits > 0 && (
          <Animated.View style={[s.summaryRow, {
            opacity: headerAnim,
            transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }],
          }]}>
            <View style={s.summaryItem}>
              <Text style={[s.summaryNum, { color: colors.success }]}>{goodHabits.length}</Text>
              <Text style={s.summaryLabel}>Good</Text>
            </View>
            <View style={[s.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={s.summaryItem}>
              <Text style={[s.summaryNum, { color: colors.danger }]}>{badHabits.length}</Text>
              <Text style={s.summaryLabel}>Bad</Text>
            </View>
            <View style={[s.summaryDivider, { backgroundColor: colors.border }]} />
            <View style={s.summaryItem}>
              <Text style={[s.summaryNum, { color: colors.primary }]}>{totalHabits}</Text>
              <Text style={s.summaryLabel}>Total</Text>
            </View>
          </Animated.View>
        )}

        {/* ── Good Habits ── */}
        <Animated.View style={[{
          opacity: goodAnim,
          transform: [{ translateY: goodAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }]}>
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={[s.dot, { backgroundColor: colors.success }]} />
                <Text style={s.sectionTitle}>Good Habits</Text>
                {goodHabits.length > 0 && (
                  <View style={[s.countPill, { backgroundColor: colors.success + '20' }]}>
                    <Text style={[s.countPillText, { color: colors.success }]}>{goodHabits.length}</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={[s.addBtn, { borderColor: colors.success }]}
                onPress={() => openModal('good')}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={16} color={colors.success} />
                <Text style={[s.addBtnText, { color: colors.success }]}>Add</Text>
              </TouchableOpacity>
            </View>

            {goodHabits.length === 0 ? (
              <EmptyHabitBox
                emoji="💪"
                text="Add a good habit to start building positive momentum"
                colors={colors}
              />
            ) : (
              goodHabits.map((habit, i) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  colors={colors}
                  delay={i * 55}
                  onDelete={() => handleDeleteHabit(habit)}
                  onReminder={() => openReminderModal(habit)}
                />
              ))
            )}
          </View>
        </Animated.View>

        {/* ── Bad Habits ── */}
        <Animated.View style={[{
          opacity: badAnim,
          transform: [{ translateY: badAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }]}>
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={[s.dot, { backgroundColor: colors.danger }]} />
                <Text style={s.sectionTitle}>Bad Habits</Text>
                {badHabits.length > 0 && (
                  <View style={[s.countPill, { backgroundColor: colors.danger + '20' }]}>
                    <Text style={[s.countPillText, { color: colors.danger }]}>{badHabits.length}</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={[s.addBtn, { borderColor: colors.danger }]}
                onPress={() => openModal('bad')}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={16} color={colors.danger} />
                <Text style={[s.addBtnText, { color: colors.danger }]}>Add</Text>
              </TouchableOpacity>
            </View>

            {badHabits.length === 0 ? (
              <EmptyHabitBox
                emoji="🚫"
                text="Track a bad habit you want to quit or reduce"
                colors={colors}
              />
            ) : (
              badHabits.map((habit, i) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  colors={colors}
                  delay={i * 55}
                  onDelete={() => handleDeleteHabit(habit)}
                  onReminder={() => openReminderModal(habit)}
                />
              ))
            )}
          </View>
        </Animated.View>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ── Add Habit Modal ── */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        onRequestClose={closeModal}
      >
        <Animated.View style={[s.modalOverlay, { opacity: modalFade }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={closeModal} activeOpacity={1} />
          <Animated.View style={[s.modalBox, { transform: [{ translateY: modalSlide }] }]}>

            {/* Top accent line */}
            <View style={[s.modalAccent, {
              backgroundColor: habitType === 'good' ? colors.success : colors.danger,
            }]} />

            {/* Handle bar */}
            <View style={[s.handleBar, { backgroundColor: colors.border }]} />

            <Text style={s.modalTitle}>
              {habitType === 'good' ? '✨ Add Good Habit' : '⚠️ Add Bad Habit'}
            </Text>
            <Text style={s.modalSubtitle}>
              {habitType === 'good'
                ? 'This will earn you points every time you log it'
                : 'This will cost you points every time you log it'}
            </Text>

            <Text style={s.inputLabel}>Habit Name</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. Morning Run, Read 30 mins"
              placeholderTextColor={colors.textSecondary}
              value={habitName}
              onChangeText={setHabitName}
              autoFocus
            />

            <Text style={s.inputLabel}>Points</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 10"
              placeholderTextColor={colors.textSecondary}
              value={habitScore}
              onChangeText={setHabitScore}
              keyboardType="numeric"
            />

            {habitScore ? (
              <View style={[s.previewPill, {
                backgroundColor: habitType === 'good' ? colors.success + '18' : colors.danger + '18',
              }]}>
                <Ionicons
                  name={habitType === 'good' ? 'arrow-up' : 'arrow-down'}
                  size={13}
                  color={habitType === 'good' ? colors.success : colors.danger}
                />
                <Text style={{ fontSize: 13, fontWeight: '800', color: habitType === 'good' ? colors.success : colors.danger }}>
                  {habitType === 'good' ? `+${habitScore}` : `-${habitScore}`} pts per log
                </Text>
              </View>
            ) : null}

            <View style={s.modalBtns}>
              <TouchableOpacity style={s.cancelBtn} onPress={closeModal}>
                <Text style={[s.cancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, {
                  backgroundColor: habitType === 'good' ? colors.success : colors.danger,
                }]}
                onPress={handleAddHabit}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark" size={18} color="#fff" />
                <Text style={s.saveBtnText}>{loading ? 'Saving...' : 'Save Habit'}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* ── Reminder Modal ── */}
      <Modal
        visible={reminderModalVisible}
        transparent
        animationType="none"
        onRequestClose={closeReminderModal}
      >
        <Animated.View style={[s.modalOverlay, { opacity: modalFade }]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={closeReminderModal} activeOpacity={1} />
          <Animated.View style={[s.modalBox, { transform: [{ translateY: modalSlide }] }]}>

            <View style={[s.modalAccent, { backgroundColor: colors.primary }]} />
            <View style={[s.handleBar, { backgroundColor: colors.border }]} />

            <Text style={s.modalTitle}>⏰ Set Reminder</Text>
            <Text style={s.modalSubtitle}>{selectedHabit?.name}</Text>

            <Text style={s.inputLabel}>Time (24-hour format)</Text>
            <View style={s.timeRow}>
              <View style={s.timeInputWrapper}>
                <TextInput
                  style={[s.timeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="08"
                  placeholderTextColor={colors.textSecondary}
                  value={reminderHour}
                  onChangeText={setReminderHour}
                  keyboardType="numeric"
                  maxLength={2}
                />
                <Text style={[s.timeUnit, { color: colors.textSecondary }]}>hr</Text>
              </View>
              <Text style={[s.timeColon, { color: colors.textSecondary }]}>:</Text>
              <View style={s.timeInputWrapper}>
                <TextInput
                  style={[s.timeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="00"
                  placeholderTextColor={colors.textSecondary}
                  value={reminderMinute}
                  onChangeText={setReminderMinute}
                  keyboardType="numeric"
                  maxLength={2}
                />
                <Text style={[s.timeUnit, { color: colors.textSecondary }]}>min</Text>
              </View>
            </View>

            <View style={[s.reminderPreview, { backgroundColor: colors.primary + '12', borderColor: colors.primary + '33' }]}>
              <Ionicons name="alarm-outline" size={16} color={colors.primary} />
              <Text style={[s.reminderPreviewText, { color: colors.primary }]}>
                Daily reminder at {reminderHour || '08'}:{reminderMinute || '00'}
              </Text>
            </View>

            <View style={s.modalBtns}>
              <TouchableOpacity style={s.cancelBtn} onPress={closeReminderModal}>
                <Text style={[s.cancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSetReminder}
                activeOpacity={0.8}
              >
                <Ionicons name="alarm-outline" size={16} color="#fff" />
                <Text style={s.saveBtnText}>Set Reminder</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </SafeAreaView>
  );
}

function EmptyHabitBox({ emoji, text, colors }) {
  return (
    <View style={{
      padding: 22, backgroundColor: colors.card,
      borderRadius: 18, borderWidth: 1,
      borderColor: colors.border, borderStyle: 'dashed',
      alignItems: 'center', gap: 8,
    }}>
      <Text style={{ fontSize: 32 }}>{emoji}</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 20, fontWeight: '500' }}>
        {text}
      </Text>
    </View>
  );
}

function HabitRow({ habit, onDelete, onReminder, colors, delay = 0 }) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const deleteScale = useRef(new Animated.Value(1)).current;
  const isPositive = habit.score > 0;
  const accentColor = isPositive ? colors.success : colors.danger;

  useEffect(() => {
    setTimeout(() => {
      Animated.spring(mountAnim, {
        toValue: 1, useNativeDriver: true, tension: 75, friction: 9,
      }).start();
    }, delay);
  }, []);

  function handleDeletePress() {
    Animated.sequence([
      Animated.spring(deleteScale, { toValue: 0.85, useNativeDriver: true, speed: 80 }),
      Animated.spring(deleteScale, { toValue: 1, useNativeDriver: true, speed: 80 }),
    ]).start(() => onDelete());
  }

  return (
    <Animated.View style={{
      opacity: mountAnim,
      transform: [
        { translateX: mountAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) },
      ],
    }}>
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: colors.card, borderRadius: 18,
        marginBottom: 10, borderWidth: 1,
        borderColor: colors.border, overflow: 'hidden',
      }}>
        {/* Left color bar */}
        <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: accentColor }} />

        {/* Info */}
        <View style={{ flex: 1, paddingVertical: 15, paddingHorizontal: 14 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, letterSpacing: -0.2 }}>
            {habit.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 }}>
            <View style={{
              paddingHorizontal: 8, paddingVertical: 2,
              borderRadius: 8, backgroundColor: accentColor + '18',
            }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: accentColor }}>
                {isPositive ? `+${habit.score}` : habit.score} pts
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: colors.textSecondary }}>per log</Text>
          </View>
        </View>

        {/* Reminder button */}
        <TouchableOpacity
          onPress={onReminder}
          style={{
            width: 38, height: 38, borderRadius: 19,
            backgroundColor: colors.primary + '14',
            justifyContent: 'center', alignItems: 'center',
            marginRight: 6,
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="alarm-outline" size={18} color={colors.primary} />
        </TouchableOpacity>

        {/* Delete button */}
        <Animated.View style={{ transform: [{ scale: deleteScale }], marginRight: 12 }}>
          <TouchableOpacity
            onPress={handleDeletePress}
            style={{
              width: 38, height: 38, borderRadius: 19,
              backgroundColor: colors.danger + '14',
              justifyContent: 'center', alignItems: 'center',
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={17} color={colors.danger} />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 22,
    paddingTop: 20, paddingBottom: 14,
  },
  headerTitle: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.6 },
  headerSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 3, fontWeight: '500' },
  notifBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border,
    justifyContent: 'center', alignItems: 'center',
  },

  summaryRow: {
    flexDirection: 'row', marginHorizontal: 20,
    marginBottom: 20, backgroundColor: colors.card,
    borderRadius: 18, borderWidth: 1,
    borderColor: colors.border, overflow: 'hidden',
  },
  summaryItem: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  summaryNum: { fontSize: 22, fontWeight: '900' },
  summaryLabel: {
    fontSize: 10, color: colors.textSecondary,
    fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 2,
  },
  summaryDivider: { width: 1 },

  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 14,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  sectionTitle: {
    fontSize: 12, fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 1.2,
  },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10 },
  countPillText: { fontSize: 11, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1.5,
  },
  addBtnText: { fontSize: 12, fontWeight: '800' },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 30, borderTopRightRadius: 30,
    paddingHorizontal: 26, paddingBottom: 36,
    paddingTop: 8, overflow: 'hidden',
  },
  modalAccent: { height: 3, marginHorizontal: -26, marginBottom: 12 },
  handleBar: {
    width: 40, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 20,
  },
  modalTitle: { fontSize: 22, fontWeight: '900', color: colors.text, marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 24, lineHeight: 20 },
  inputLabel: {
    fontSize: 11, fontWeight: '800',
    color: colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 8,
  },
  input: {
    backgroundColor: colors.surface, borderWidth: 1,
    borderColor: colors.border, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: colors.text, marginBottom: 18,
    fontWeight: '500',
  },
  previewPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'flex-start', paddingHorizontal: 14,
    paddingVertical: 8, borderRadius: 20, marginBottom: 24,
  },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: {
    flex: 1, paddingVertical: 16, borderRadius: 16,
    borderWidth: 1.5, borderColor: colors.border, alignItems: 'center',
  },
  cancelBtnText: { fontWeight: '700', fontSize: 15 },
  saveBtn: {
    flex: 1.4, paddingVertical: 16, borderRadius: 16,
    alignItems: 'center', flexDirection: 'row',
    justifyContent: 'center', gap: 8,
  },
  saveBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },

  timeRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 12, marginBottom: 18,
  },
  timeInputWrapper: { flex: 1, alignItems: 'center' },
  timeInput: {
    width: '100%', borderWidth: 1,
    borderRadius: 14, padding: 16, fontSize: 30,
    fontWeight: '900', textAlign: 'center',
  },
  timeUnit: { fontSize: 11, fontWeight: '700', marginTop: 6, textTransform: 'uppercase', letterSpacing: 1 },
  timeColon: { fontSize: 32, fontWeight: '900', marginBottom: 20 },
  reminderPreview: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8,
  },
  reminderPreviewText: { fontSize: 13, fontWeight: '700' },
});