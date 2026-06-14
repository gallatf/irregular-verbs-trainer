import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import FlashCard from '@/components/FlashCard';
import { useProgress } from '@/hooks/useProgress';
import { useSession, recordResult } from '@/hooks/useSession';
import verbs from '../../assets/data/irregular-verbs.json';

export default function PracticeScreen() {
  const { progress, setProgress, loaded } = useProgress();
  const { current, next, requeueCurrent } = useSession(verbs, 'due', progress);

  if (!loaded) {
    return (
      <View style={styles.container}>
        <Text>Loading…</Text>
      </View>
    );
  }

  if (!current) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>All caught up!</Text>
        <Text style={styles.subtitle}>No verbs are due for practice right now.</Text>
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
      <FlashCard verb={current} onRate={handleRate} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
});
