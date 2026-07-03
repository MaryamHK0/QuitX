import { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, Dimensions, Animated,
} from 'react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient, Stop, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { auth } from '../firebase/config';
import { getScoreHistory } from '../services/scoreService';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 40;
const CHART_HEIGHT = 220;
const BASELINE_Y = CHART_HEIGHT / 2;
const PADDING_X = 16;

export default function HistoryScreen() {
  const { colors, isDark } = useTheme();
  const [activeRange, setActiveRange] = useState('week');
  const [chartData, setChartData] = useState([]);
  const [stats, setStats] = useState({ best: 0, worst: 0, average: 0, total: 0 });
  const [selectedPoint, setSelectedPoint] = useState(null);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.stagger(80, [
      Animated.spring(headerAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }),
      Animated.spring(fadeAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }),
      Animated.spring(statsAnim, { toValue: 1, useNativeDriver: true, tension: 70, friction: 9 }),
    ]).start();
    loadHistory(activeRange);
  }, []);

  useEffect(() => { loadHistory(activeRange); }, [activeRange]);

  async function loadHistory(range) {
    const userId = auth.currentUser?.uid;
    if (!userId) return;
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 0.96, duration: 180, useNativeDriver: true }),
    ]).start(async () => {
      const data = await getScoreHistory(userId, range);
      setChartData(data.chartData);
      setStats(data.stats);
      setSelectedPoint(null);
      Animated.parallel([
        Animated.spring(fadeAnim, { toValue: 1, useNativeDriver: true, tension: 60 }),
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 60 }),
      ]).start();
      startPulse();
    });
  }

  function startPulse() {
    pulseAnim.setValue(0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.2, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }

  function buildECGPath() {
    if (chartData.length < 2) return null;
    const maxAbs = Math.max(...chartData.map(d => Math.abs(d.score)), 1);
    const usableWidth = CHART_WIDTH - PADDING_X * 2;
    const maxSpikeHeight = BASELINE_Y - 24;
    const points = chartData.map((d, i) => ({
      x: PADDING_X + (i / (chartData.length - 1)) * usableWidth,
      spikeY: BASELINE_Y - (d.score / maxAbs) * maxSpikeHeight,
      score: d.score,
      day: d.day,
    }));
    const segW = usableWidth / Math.max(chartData.length - 1, 1);
    const halfSpike = Math.min(segW * 0.25, 12);
    let path = `M ${points[0].x} ${BASELINE_Y}`;
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      const prev = points[i - 1];
      const midX = (prev.x + p.x) / 2;
      if (Math.abs(p.score) < 1) {
        path += ` L ${p.x} ${BASELINE_Y}`;
      } else {
        path += ` L ${midX - halfSpike * 2} ${BASELINE_Y}`;
        if (p.score > 0) {
          path += ` L ${midX - halfSpike} ${BASELINE_Y + 6}`;
          path += ` L ${midX} ${p.spikeY}`;
          path += ` L ${midX + halfSpike} ${BASELINE_Y + 3}`;
        } else {
          path += ` L ${midX - halfSpike} ${BASELINE_Y - 6}`;
          path += ` L ${midX} ${p.spikeY}`;
          path += ` L ${midX + halfSpike} ${BASELINE_Y - 3}`;
        }
        path += ` L ${p.x} ${BASELINE_Y}`;
      }
    }
    return { path, points };
  }

  function getDotColor(score) {
    if (score > 0) return colors.success;
    if (score < 0) return colors.danger;
    return colors.textSecondary;
  }

  function getRangeLabel() {
    if (activeRange === 'week') return 'Last 7 Days';
    if (activeRange === 'month') return 'Last 30 Days';
    return 'Last 3 Months';
  }

  const ecg = buildECGPath();
  const s = makeStyles(colors);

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
            <Text style={s.headerTitle}>Life Pulse</Text>
            <Text style={s.headerSubtitle}>{getRangeLabel()}</Text>
          </View>
          <Animated.View style={[s.liveBadge, {
            opacity: pulseAnim,
            backgroundColor: colors.success + '22',
          }]}>
            <Animated.View style={[s.liveDot, {
              backgroundColor: colors.success,
              transform: [{ scale: pulseAnim.interpolate({ inputRange: [0.2, 1], outputRange: [0.8, 1.3] }) }],
            }]} />
            <Text style={[s.liveText, { color: colors.success }]}>LIVE</Text>
          </Animated.View>
        </Animated.View>

        {/* Range Selector */}
        <Animated.View style={[s.rangeSelector, {
          opacity: headerAnim,
          transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }],
        }]}>
          {['week', 'month', 'quarter'].map(range => (
            <TouchableOpacity
              key={range}
              style={[s.rangeBtn, activeRange === range && { backgroundColor: colors.primary }]}
              onPress={() => setActiveRange(range)}
              activeOpacity={0.8}
            >
              <Text style={[s.rangeBtnText, activeRange === range ? { color: '#fff' } : { color: colors.textSecondary }]}>
                {range === 'week' ? '7 Days' : range === 'month' ? '30 Days' : '90 Days'}
              </Text>
            </TouchableOpacity>
          ))}
        </Animated.View>

        {/* ECG Chart */}
        <Animated.View style={[s.chartCard, {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }]}>
          {/* Score display */}
          <View style={s.chartHeader}>
            {selectedPoint ? (
              <>
                <Text style={s.chartDay}>{selectedPoint.day}</Text>
                <Text style={[s.chartScore, { color: getDotColor(selectedPoint.score) }]}>
                  {selectedPoint.score > 0 ? `+${selectedPoint.score}` : selectedPoint.score}
                </Text>
                <Text style={s.chartHint}>tap again to deselect</Text>
              </>
            ) : (
              <>
                <Text style={s.chartDay}>Your heartbeat of progress</Text>
                <Text style={[s.chartScore, { color: colors.primary }]}>
                  {stats.total > 0 ? `+${stats.total}` : stats.total}
                </Text>
                <Text style={s.chartHint}>tap any point to inspect</Text>
              </>
            )}
          </View>

          {/* SVG */}
          {ecg ? (
            <>
              <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                <Defs>
                  <LinearGradient id="ecgGrad" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor={colors.primary} stopOpacity="0.5" />
                    <Stop offset="0.6" stopColor={colors.primary} stopOpacity="1" />
                    <Stop offset="1" stopColor={colors.success} stopOpacity="0.7" />
                  </LinearGradient>
                </Defs>

                {/* Grid lines */}
                {[0.25, 0.5, 0.75].map((frac, i) => (
                  <Line
                    key={i}
                    x1={PADDING_X} y1={CHART_HEIGHT * frac}
                    x2={CHART_WIDTH - PADDING_X} y2={CHART_HEIGHT * frac}
                    stroke={colors.border}
                    strokeWidth={0.6}
                    strokeDasharray={i === 1 ? '1 0' : '4 6'}
                    opacity={i === 1 ? 0.9 : 0.4}
                  />
                ))}

                {/* +/- indicators */}
                <G>
                  <Line x1={PADDING_X - 5} y1={26} x2={PADDING_X + 5} y2={26} stroke={colors.success} strokeWidth={1.5} />
                  <Line x1={PADDING_X} y1={21} x2={PADDING_X} y2={31} stroke={colors.success} strokeWidth={1.5} />
                  <Line x1={PADDING_X - 5} y1={CHART_HEIGHT - 26} x2={PADDING_X + 5} y2={CHART_HEIGHT - 26} stroke={colors.danger} strokeWidth={1.5} />
                </G>

                {/* ECG line */}
                <Path
                  d={ecg.path}
                  stroke="url(#ecgGrad)"
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Dots */}
                {ecg.points.map((p, i) => {
                  const isSelected = selectedPoint?.day === p.day;
                  const isLast = i === ecg.points.length - 1;
                  const dotColor = getDotColor(p.score);
                  return (
                    <Circle
                      key={i}
                      cx={p.x} cy={BASELINE_Y}
                      r={isSelected ? 8 : isLast ? 6 : 4}
                      fill={isSelected || isLast ? dotColor : colors.card}
                      stroke={dotColor}
                      strokeWidth={isSelected ? 0 : 2}
                      onPress={() => setSelectedPoint(isSelected ? null : p)}
                    />
                  );
                })}
              </Svg>

              {/* X labels */}
              <View style={s.xAxisRow}>
                {chartData
                  .filter((_, i) => {
                    if (chartData.length <= 7) return true;
                    if (chartData.length <= 30) return i % 5 === 0;
                    return i % 15 === 0;
                  })
                  .map((d, i) => (
                    <Text key={i} style={s.xLabel}>{d.day}</Text>
                  ))}
              </View>
            </>
          ) : (
            <View style={s.noData}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>💓</Text>
              <Text style={s.noDataTitle}>No pulse yet</Text>
              <Text style={s.noDataText}>Start logging habits to see your Life Pulse come alive</Text>
            </View>
          )}

          {/* Legend */}
          <View style={s.legend}>
            {[
              { color: colors.success, label: 'Positive spike' },
              { color: colors.danger, label: 'Negative dip' },
              { color: colors.primary, label: 'Today' },
            ].map((item, i) => (
              <View key={i} style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: item.color }]} />
                <Text style={s.legendText}>{item.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Stats Grid */}
        <Animated.View style={[s.statsGrid, {
          opacity: statsAnim,
          transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        }]}>
          {[
            { emoji: '☀️', label: 'Best Day', value: stats.best > 0 ? `+${stats.best}` : `${stats.best}`, color: colors.success },
            { emoji: '🌧️', label: 'Worst Day', value: `${stats.worst}`, color: colors.danger },
            { emoji: '📊', label: 'Average', value: stats.average > 0 ? `+${stats.average}` : `${stats.average}`, color: colors.primary },
            { emoji: '🎯', label: 'Total', value: stats.total > 0 ? `+${stats.total}` : `${stats.total}`, color: '#FFD700' },
          ].map((item, i) => (
            <View key={i} style={s.statCard}>
              <Text style={{ fontSize: 24, marginBottom: 4 }}>{item.emoji}</Text>
              <Text style={[s.statValue, { color: item.color }]}>{item.value}</Text>
              <Text style={s.statLabel}>{item.label}</Text>
            </View>
          ))}
        </Animated.View>

        <View style={{ height: 32 }} />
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
  liveBadge: {
    flexDirection: 'row', alignItems: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
  },
  liveDot: { width: 7, height: 7, borderRadius: 3.5 },
  liveText: { fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  rangeSelector: {
    flexDirection: 'row', marginHorizontal: 20,
    marginVertical: 16, backgroundColor: colors.card,
    borderRadius: 16, padding: 5, gap: 4,
    borderWidth: 1, borderColor: colors.border,
  },
  rangeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
  rangeBtnText: { fontSize: 12, fontWeight: '800' },
  chartCard: {
    marginHorizontal: 20, backgroundColor: colors.card,
    borderRadius: 24, borderWidth: 1,
    borderColor: colors.border, paddingTop: 20,
    paddingBottom: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  chartHeader: { alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 },
  chartDay: { fontSize: 12, color: colors.textSecondary, fontWeight: '700', letterSpacing: 0.5 },
  chartScore: { fontSize: 40, fontWeight: '900', letterSpacing: -2, marginTop: 2 },
  chartHint: { fontSize: 10, color: colors.textSecondary, marginTop: 3, opacity: 0.5 },
  xAxisRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: PADDING_X + 4, marginTop: 6,
  },
  xLabel: { fontSize: 9, color: colors.textSecondary, fontWeight: '700' },
  legend: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 20, marginTop: 16, paddingTop: 14,
    marginHorizontal: 16, borderTopWidth: 1, borderTopColor: colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  noData: { alignItems: 'center', paddingVertical: 50, paddingHorizontal: 40 },
  noDataTitle: { fontSize: 18, fontWeight: '900', color: colors.textSecondary },
  noDataText: {
    color: colors.textSecondary, fontSize: 13,
    textAlign: 'center', lineHeight: 20, marginTop: 8, opacity: 0.6,
  },
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    marginHorizontal: 20, marginTop: 16, gap: 12,
  },
  statCard: {
    width: (width - 52) / 2, backgroundColor: colors.card,
    borderRadius: 20, padding: 18, borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04, shadowRadius: 8, elevation: 1,
  },
  statValue: { fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: {
    fontSize: 11, color: colors.textSecondary,
    fontWeight: '700', textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 4,
  },
});