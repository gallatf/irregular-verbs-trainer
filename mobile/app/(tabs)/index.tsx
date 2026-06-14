import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import FlashCard from '@/components/FlashCard';
import TypeCard from '@/components/TypeCard';
import { useProgress } from '@/hooks/useProgress';
import { useSession, recordResult } from '@/hooks/useSession';
import verbs from '../../assets/data/irregular-verbs.json';

type Mode = 'flashcard' | 'type';

export default function PracticeScreen() {
  const { progress, setProgress, loaded } = useProgress();
  const { current, next, requeueCurrent } = useSession(verbs, 'due', progress);
  const [mode, setMode] = useState<Mode>('flashcard');

  if (!loaded) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text>Loading…</Text>
        </View>
      </View>
    );
  }

  if (!current) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>All caught up!</Text>
          <Text style={styles.subtitle}>No verbs are due for practice right now.</Text>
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
    <View style={styles.container}>
      <View style={styles.content}>
        {mode === 'flashcard' ? (
          <FlashCard verb={current} onRate={handleRate} />
        ) : (
          <TypeCard verb={current} onResult={handleRate} />
        )}
      </View>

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
});
