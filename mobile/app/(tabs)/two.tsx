import { useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import { useProgress } from '@/hooks/useProgress';
import { reportRow, reportSummary, currentStreak, verbStatus } from '@shared/logic.js';
import type { Verb } from '@/hooks/useSession';
import verbs from '../../assets/data/irregular-verbs.json';

type ReportFilter = 'all' | 'difficult' | 'practiced' | 'known';
type ReportSort = 'accuracy' | 'verb' | 'attempts';

const REPORT_FILTERS: { key: ReportFilter; label: string }[] = [
  { key: 'difficult', label: 'Difficult' },
  { key: 'practiced', label: 'All practiced' },
  { key: 'known', label: 'Known' },
  { key: 'all', label: 'All' },
];

const REPORT_SORTS: { key: ReportSort; label: string }[] = [
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'verb', label: 'Verb' },
  { key: 'attempts', label: 'Attempts' },
];

function nextSort(sort: ReportSort): ReportSort {
  const i = REPORT_SORTS.findIndex((s) => s.key === sort);
  return REPORT_SORTS[(i + 1) % REPORT_SORTS.length].key;
}

const TREND_CHAR: Record<string, string> = {
  improving: '↑',
  declining: '↓',
  stable: '→',
};

const TREND_STYLE: Record<string, keyof typeof styles> = {
  improving: 'trendUp',
  declining: 'trendDown',
  stable: 'trendStable',
};

const STATUS_LABEL: Record<string, string> = {
  new: 'New',
  known: 'Known',
  difficult: 'Difficult',
};

export default function ReportScreen() {
  const { progress, loaded } = useProgress();
  const [filter, setFilter] = useState<ReportFilter>('all');
  const [sort, setSort] = useState<ReportSort>('accuracy');

  if (!loaded) {
    return (
      <View style={styles.container}>
        <Text>Loading…</Text>
      </View>
    );
  }

  const summary = reportSummary(verbs as Verb[], progress);
  const accuracyPct = summary.accuracy === null ? '—' : `${Math.round(summary.accuracy * 100)}%`;

  // Overall streak across all attempts, in chronological order.
  const allHistory: boolean[] = [];
  for (const v of verbs as Verb[]) {
    const p = progress[v.id];
    if (p?.history) allHistory.push(...p.history);
  }
  const streak = currentStreak(allHistory);

  let rows = (verbs as Verb[]).map((v) => ({ ...reportRow(v, progress), status: verbStatus(v.id, progress) }));

  if (filter === 'difficult') rows = rows.filter((r) => r.missed > r.knew);
  else if (filter === 'practiced') rows = rows.filter((r) => r.seen > 0);
  else if (filter === 'known') rows = rows.filter((r) => r.seen > 0 && r.knew >= r.missed);

  if (sort === 'accuracy') rows = [...rows].sort((a, b) => (a.accuracy ?? -1) - (b.accuracy ?? -1));
  else if (sort === 'verb') rows = [...rows].sort((a, b) => a.verb.infinitive.localeCompare(b.verb.infinitive));
  else if (sort === 'attempts') rows = [...rows].sort((a, b) => b.seen - a.seen);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Report</Text>

      <View style={styles.summaryGrid}>
        <SummaryTile label="Practiced" value={`${summary.practiced}/${verbs.length}`} />
        <SummaryTile label="Accuracy" value={accuracyPct} />
        <SummaryTile label="Mastered" value={String(summary.mastered)} />
        <SummaryTile label="Difficult" value={String(summary.difficult)} />
        <SummaryTile label="Not seen" value={String(summary.notSeen)} />
        <SummaryTile label="Streak" value={String(streak)} />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.filterGroup}>
          {REPORT_FILTERS.map(({ key, label }) => (
            <Pressable
              key={key}
              style={[styles.toggleButton, filter === key && styles.toggleButtonActive]}
              onPress={() => setFilter(key)}
            >
              <Text style={[styles.toggleButtonText, filter === key && styles.toggleButtonTextActive]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.sortButton} onPress={() => setSort(nextSort(sort))}>
          <Text style={styles.sortButtonText}>
            Sort: {REPORT_SORTS.find((s) => s.key === sort)?.label} ⇄
          </Text>
        </Pressable>
      </View>

      {rows.length === 0 ? (
        <Text style={styles.emptyText}>No verbs match this filter yet.</Text>
      ) : (
      <FlatList
        data={rows}
        keyExtractor={(item) => item.verb.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const pct = item.accuracy === null ? '—' : `${Math.round(item.accuracy * 100)}%`;
          const trendChar = item.trend ? TREND_CHAR[item.trend] ?? '—' : '—';
          const trendStyle = item.trend ? styles[TREND_STYLE[item.trend]] : styles.trendStable;
          const dots: boolean[] = item.history.slice(-5);
          return (
            <View style={styles.row}>
              <View style={styles.rowMain}>
                <Text style={styles.verbName}>{item.verb.infinitive}</Text>
                <Text style={[styles.statusBadge, styles[`status_${item.status}` as keyof typeof styles]]}>
                  {STATUS_LABEL[item.status] ?? item.status}
                </Text>
              </View>
              <View style={styles.rowStats}>
                <Text style={styles.rowStat}>Seen: {item.seen}</Text>
                <Text style={styles.rowStat}>Acc: {pct}</Text>
                <Text style={[styles.rowStat, trendStyle]}>{trendChar}</Text>
                {dots.length > 0 ? (
                  <View style={styles.dotsRow}>
                    {dots.map((correct: boolean, i: number) => (
                      <Text
                        key={i}
                        style={correct ? styles.dotCorrect : styles.dotMissed}
                      >
                        {correct ? '●' : '○'}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          );
        }}
      />
      )}
    </View>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    paddingTop: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 4,
    marginBottom: 8,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 102, 204, 0.08)',
  },
  tileValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0066cc',
  },
  tileLabel: {
    fontSize: 10,
    opacity: 0.7,
    marginTop: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  filterGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flexShrink: 1,
    gap: 6,
  },
  toggleButton: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0066cc',
  },
  toggleButtonActive: {
    backgroundColor: '#0066cc',
  },
  toggleButtonText: {
    color: '#0066cc',
    fontWeight: '600',
    fontSize: 12,
  },
  toggleButtonTextActive: {
    color: '#fff',
  },
  sortButton: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#666',
  },
  sortButtonText: {
    color: '#666',
    fontWeight: '600',
    fontSize: 12,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 24,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 6,
    paddingBottom: 24,
  },
  row: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  verbName: {
    fontSize: 15,
    fontWeight: '600',
  },
  statusBadge: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    color: '#fff',
  },
  status_new: {
    backgroundColor: '#757575',
  },
  status_known: {
    backgroundColor: '#2e7d32',
  },
  status_difficult: {
    backgroundColor: '#c62828',
  },
  rowStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowStat: {
    fontSize: 12,
    opacity: 0.8,
  },
  trendUp: {
    color: '#16a34a',
    fontWeight: '700',
    opacity: 1,
  },
  trendDown: {
    color: '#dc2626',
    fontWeight: '700',
    opacity: 1,
  },
  trendStable: {
    color: '#888',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 'auto',
  },
  dotCorrect: {
    fontSize: 12,
    color: '#16a34a',
  },
  dotMissed: {
    fontSize: 12,
    color: '#dc2626',
  },
});
