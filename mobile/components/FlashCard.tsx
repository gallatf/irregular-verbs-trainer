import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import type { Verb } from '@/hooks/useSession';

type Props = {
  verb: Verb;
  onRate: (knew: boolean) => void;
};

// Flashcard mode: show the infinitive, reveal the answer, then let the
// learner self-rate. Mirrors the flashcard flow in app/app.js (reveal/rate).
export default function FlashCard({ verb, onRate }: Props) {
  const [revealed, setRevealed] = useState(false);

  function handleRate(knew: boolean) {
    setRevealed(false);
    onRate(knew);
  }

  return (
    <View style={styles.card}>
      <Text style={styles.infinitive}>{verb.infinitive}</Text>

      {revealed ? (
        <View style={styles.answer}>
          <Text style={styles.form}>{verb.pastSimple}</Text>
          <Text style={styles.form}>{verb.pastParticiple}</Text>
          {verb.translationCs ? <Text style={styles.translation}>{verb.translationCs}</Text> : null}

          <View style={styles.ratingRow}>
            <Pressable style={[styles.button, styles.missedButton]} onPress={() => handleRate(false)}>
              <Text style={styles.buttonText}>I didn't know it</Text>
            </Pressable>
            <Pressable style={[styles.button, styles.knewButton]} onPress={() => handleRate(true)}>
              <Text style={styles.buttonText}>I knew it</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={[styles.button, styles.revealButton]} onPress={() => setRevealed(true)}>
          <Text style={styles.buttonText}>Reveal</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    alignItems: 'center',
    gap: 24,
  },
  infinitive: {
    fontSize: 40,
    fontWeight: '700',
  },
  answer: {
    alignItems: 'center',
    gap: 8,
  },
  form: {
    fontSize: 24,
    fontWeight: '600',
  },
  translation: {
    fontSize: 16,
    opacity: 0.7,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    minWidth: 120,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  revealButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 40,
  },
  knewButton: {
    backgroundColor: '#2e7d32',
  },
  missedButton: {
    backgroundColor: '#c62828',
  },
});
