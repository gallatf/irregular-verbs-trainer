import { FlatList, StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import { useProgress } from '@/hooks/useProgress';
import { reportRow, reportSummary, currentStreak, verbStatus } from '@shared/logic.js';
import type { Verb } from '@/hooks/useSession';
import verbs from '../../assets/data/irregular-verbs.json';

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

  const rows = (verbs as Verb[]).map((v) => ({ ...reportRow(v, progress), status: verbStatus(v.id, progress) }));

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
                <Text style={[styles.rowStat, trendStyle]}>Trend: {trendChar}</Text>
              </View>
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
          );
        }}
      />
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
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  tile: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 102, 204, 0.08)',
  },
  tileValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0066cc',
  },
  tileLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 8,
    paddingBottom: 24,
  },
  row: {
    borderRadius: 10,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  rowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  verbName: {
    fontSize: 16,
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
    gap: 16,
  },
  rowStat: {
    fontSize: 13,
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
    marginTop: 6,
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
