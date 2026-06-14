import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';

import { Text, View } from '@/components/Themed';
import type { Verb } from '@/hooks/useSession';
import { matchesExpected, isNearMiss } from '@shared/logic.js';

type Props = {
  verb: Verb;
  onResult: (allCorrect: boolean) => void;
};

type Phase = 'input' | 'retry' | 'result';

// Type mode: user types the past simple and past participle, the app checks
// via matchesExpected/isNearMiss, allows one retry on a near miss, then
// reveals the correct answer. Mirrors the type-mode flow in app/app.js
// (checkAnswer/enterRetry/finaliseAnswer/showResult).
export default function TypeCard({ verb, onResult }: Props) {
  const [pastSimple, setPastSimple] = useState('');
  const [pastParticiple, setPastParticiple] = useState('');
  const [phase, setPhase] = useState<Phase>('input');
  const [retrying, setRetrying] = useState(false);
  const [nearMiss, setNearMiss] = useState<{ ps: boolean; pp: boolean }>({ ps: false, pp: false });
  const [result, setResult] = useState<{ psCorrect: boolean; ppCorrect: boolean } | null>(null);
  const pastParticipleRef = useRef<TextInput>(null);

  function reset() {
    setPastSimple('');
    setPastParticiple('');
    setPhase('input');
    setRetrying(false);
    setNearMiss({ ps: false, pp: false });
    setResult(null);
  }

  function handleNext(allCorrect: boolean) {
    onResult(allCorrect);
    reset();
  }

  function check() {
    const psCorrect = matchesExpected(pastSimple, verb.pastSimple);
    const ppCorrect = matchesExpected(pastParticiple, verb.pastParticiple);
    const allCorrect = psCorrect && ppCorrect;

    if (!retrying && !allCorrect) {
      const psNearMiss = !psCorrect && isNearMiss(pastSimple, verb.pastSimple);
      const ppNearMiss = !ppCorrect && isNearMiss(pastParticiple, verb.pastParticiple);
      if ((psCorrect || psNearMiss) && (ppCorrect || ppNearMiss)) {
        setRetrying(true);
        setNearMiss({ ps: psNearMiss, pp: ppNearMiss });
        setPhase('retry');
        return;
      }
    }

    setResult({ psCorrect, ppCorrect });
    setPhase('result');
  }

  return (
    <View style={styles.card}>
      <Text style={styles.infinitive}>{verb.infinitive}</Text>

      {phase !== 'result' ? (
        <View style={styles.form}>
          <TextInput
            style={[styles.input, nearMiss.ps && styles.inputNearMiss]}
            placeholder="Past simple"
            placeholderTextColor="#999"
            value={pastSimple}
            onChangeText={(text) => {
              setPastSimple(text);
              if (nearMiss.ps) setNearMiss((n) => ({ ...n, ps: false }));
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="next"
            onSubmitEditing={() => pastParticipleRef.current?.focus()}
            blurOnSubmit={false}
          />
          <TextInput
            ref={pastParticipleRef}
            style={[styles.input, nearMiss.pp && styles.inputNearMiss]}
            placeholder="Past participle"
            placeholderTextColor="#999"
            value={pastParticiple}
            onChangeText={(text) => {
              setPastParticiple(text);
              if (nearMiss.pp) setNearMiss((n) => ({ ...n, pp: false }));
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="done"
            onSubmitEditing={check}
          />

          {phase === 'retry' ? (
            <Text style={styles.retryHint}>So close! Fix the highlighted spelling and try again.</Text>
          ) : null}

          <Pressable style={[styles.button, styles.checkButton]} onPress={check}>
            <Text style={styles.buttonText}>Check</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.resultArea}>
          <Text
            style={[
              styles.resultBanner,
              result?.psCorrect && result?.ppCorrect ? styles.correctBanner : styles.incorrectBanner,
            ]}
          >
            {result?.psCorrect && result?.ppCorrect ? 'Correct!' : 'Not quite'}
          </Text>

          <ResultRow
            value={pastSimple}
            correct={!!result?.psCorrect}
            expected={verb.pastSimple}
          />
          <ResultRow
            value={pastParticiple}
            correct={!!result?.ppCorrect}
            expected={verb.pastParticiple}
          />

          {verb.translationCs ? <Text style={styles.translation}>{verb.translationCs}</Text> : null}

          <Pressable
            style={[styles.button, styles.nextButton]}
            onPress={() => handleNext(!!result?.psCorrect && !!result?.ppCorrect)}
          >
            <Text style={styles.buttonText}>Next</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function ResultRow({ value, correct, expected }: { value: string; correct: boolean; expected: string }) {
  return (
    <View style={styles.resultRow}>
      <Text style={[styles.resultUser, correct ? styles.correctText : styles.incorrectText]}>
        {value || '(empty)'}
      </Text>
      {!correct ? <Text style={styles.resultCorrect}>{expected}</Text> : null}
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
  form: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    width: '100%',
    backgroundColor: '#fff',
    color: '#000',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 18,
  },
  inputNearMiss: {
    borderColor: '#f59e0b',
    borderWidth: 2,
  },
  retryHint: {
    fontSize: 15,
    fontWeight: '600',
    color: '#92400e',
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fcd34d',
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    textAlign: 'center',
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
  checkButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 40,
    marginTop: 8,
  },
  nextButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 40,
    marginTop: 16,
  },
  resultArea: {
    alignItems: 'center',
    gap: 8,
    width: '100%',
  },
  resultBanner: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  correctBanner: {
    color: '#2e7d32',
  },
  incorrectBanner: {
    color: '#c62828',
  },
  resultRow: {
    alignItems: 'center',
    gap: 2,
  },
  resultUser: {
    fontSize: 24,
    fontWeight: '600',
  },
  correctText: {
    color: '#2e7d32',
  },
  incorrectText: {
    color: '#c62828',
  },
  resultCorrect: {
    fontSize: 16,
    opacity: 0.7,
  },
  translation: {
    fontSize: 16,
    opacity: 0.7,
  },
});
