import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import FlashCard from '@/components/FlashCard';
import TypeCard from '@/components/TypeCard';
import { useProgress } from '@/hooks/useProgress';
import { useSession, recordResult } from '@/hooks/useSession';
import { filteredDeck, nextDueIn } from '@shared/logic.js';
import verbs from '../../assets/data/irregular-verbs.json';

type Mode = 'flashcard' | 'type';
type Filter = 'due' | 'difficult' | 'all';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'due', label: 'Due' },
  { key: 'difficult', label: 'Difficult' },
  { key: 'all', label: 'All' },
];

export default function PracticeScreen() {
  const { progress, setProgress, loaded } = useProgress();
  const [filter, setFilter] = useState<Filter>('due');
  const { current, next, requeueCurrent } = useSession(verbs, filter, progress);
  const [mode, setMode] = useState<Mode>('flashcard');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (!loaded) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text>Loading…</Text>
        </View>
      </View>
    );
  }

  function handleRate(knew: boolean) {
    setProgress(recordResult(progress, current!.id, knew));
    if (!knew) requeueCurrent();
    next();
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.filterToggle}>
        {FILTERS.map(({ key, label }) => (
          <Pressable
            key={key}
            style={[styles.filterButton, filter === key && styles.filterButtonActive]}
            onPress={() => setFilter(key)}
          >
            <Text style={[styles.filterButtonText, filter === key && styles.filterButtonTextActive]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.content, mode === 'type' && styles.contentTop]}>
        {current ? (
          mode === 'flashcard' ? (
            <FlashCard verb={current} onRate={handleRate} />
          ) : (
            <TypeCard verb={current} onResult={handleRate} />
          )
        ) : (
          <EmptyFilterState filter={filter} progress={progress} onSetFilter={setFilter} />
        )}
      </View>

      {mode === 'type' && keyboardVisible ? null : (
        <View style={styles.modeToggle}>
          <Pressable
            style={[styles.modeButton, mode === 'flashcard' && styles.modeButtonActive]}
            onPress={() => setMode('flashcard')}
          >
            <Text style={[styles.modeButtonText, mode === 'flashcard' && styles.modeButtonTextActive]}>
              Flashcards
            </Text>
          </Pressable>
          <Pressable
            style={[styles.modeButton, mode === 'type' && styles.modeButtonActive]}
            onPress={() => setMode('type')}
          >
            <Text style={[styles.modeButtonText, mode === 'type' && styles.modeButtonTextActive]}>
              Type answers
            </Text>
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

// Mirrors showEmptyFilterState() in app/app.js: explains why the deck is
// empty for the current filter and offers a way to switch to a broader one.
function EmptyFilterState({
  filter,
  progress,
  onSetFilter,
}: {
  filter: Filter;
  progress: Parameters<typeof filteredDeck>[2];
  onSetFilter: (filter: Filter) => void;
}) {
  const nextDue = nextDueIn(progress);
  const nextDueText = nextDue ? `Next verb due in ${nextDue}.` : null;

  let message: string;
  let actions: { label: string; filter: Filter; primary: boolean }[];

  if (filter === 'due') {
    message = 'All caught up!';
    const difficultCount = filteredDeck(verbs, 'difficult', progress).length;
    if (difficultCount > 0) {
      actions = [
        { label: `Practice ${difficultCount} difficult verb${difficultCount === 1 ? '' : 's'}`, filter: 'difficult', primary: true },
        { label: 'Practice all verbs', filter: 'all', primary: false },
      ];
    } else {
      actions = [{ label: 'Practice all verbs', filter: 'all', primary: true }];
    }
  } else if (filter === 'difficult') {
    message = 'No difficult verbs — great work!';
    actions = [{ label: 'Practice all verbs', filter: 'all', primary: true }];
  } else {
    message = 'No verbs match this filter yet.';
    actions = [{ label: 'Show all verbs', filter: 'all', primary: true }];
  }

  return (
    <View style={styles.emptyState}>
      <Text style={styles.title}>{message}</Text>
      {nextDueText ? <Text style={styles.subtitle}>{nextDueText}</Text> : null}
      <View style={styles.emptyActions}>
        {actions.map(({ label, filter: f, primary }) => (
          <Pressable
            key={f}
            style={[styles.button, primary ? styles.buttonPrimary : styles.buttonSecondary]}
            onPress={() => onSetFilter(f)}
          >
            <Text style={primary ? styles.buttonPrimaryText : styles.buttonSecondaryText}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentTop: {
    justifyContent: 'flex-start',
    paddingTop: 8,
  },
  filterToggle: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingBottom: 16,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0066cc',
  },
  filterButtonActive: {
    backgroundColor: '#0066cc',
  },
  filterButtonText: {
    color: '#0066cc',
    fontWeight: '600',
    fontSize: 14,
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  modeToggle: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingTop: 16,
  },
  modeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0066cc',
  },
  modeButtonActive: {
    backgroundColor: '#0066cc',
  },
  modeButtonText: {
    color: '#0066cc',
    fontWeight: '600',
    fontSize: 14,
  },
  modeButtonTextActive: {
    color: '#fff',
  },
  emptyState: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  emptyActions: {
    marginTop: 16,
    gap: 12,
    alignItems: 'center',
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    minWidth: 200,
    alignItems: 'center',
  },
  buttonPrimary: {
    backgroundColor: '#0066cc',
  },
  buttonPrimaryText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: '#0066cc',
  },
  buttonSecondaryText: {
    color: '#0066cc',
    fontWeight: '600',
    fontSize: 16,
  },
});
