import { useCallback, useEffect, useRef, useState } from 'react';
import { filteredDeck, pickWeighted, computeNextDue } from '@shared/logic.js';
import type { Progress, VerbProgress } from './useProgress';

export type Verb = {
  id: string;
  infinitive: string;
  pastSimple: string;
  pastParticiple: string;
  translationCs?: string;
  difficulty: number;
};

type Filter = 'all' | 'new' | 'difficult' | 'due';

// Session queue logic mirroring startSession/nextCard/requeueCurrentVerb in
// app/app.js: walks through a weighted, shuffled deck and re-queues missed
// verbs a few cards later so they come back up for review.
export function useSession(verbs: Verb[], filter: Filter, progress: Progress) {
  const [current, setCurrent] = useState<Verb | null>(null);
  const queueRef = useRef<Verb[]>([]);

  const buildQueue = useCallback((lastId: string | null) => {
    const deck = filteredDeck(verbs, filter, progress);
    const queue: Verb[] = [];
    const remaining = [...deck];
    let last = lastId;
    while (remaining.length) {
      const next = pickWeighted(remaining, progress, last as Parameters<typeof pickWeighted>[2]);
      queue.push(next);
      remaining.splice(remaining.findIndex((v) => v.id === next.id), 1);
      last = next.id;
    }
    return queue;
  }, [verbs, filter, progress]);

  useEffect(() => {
    queueRef.current = buildQueue(current?.id ?? null);
    setCurrent(queueRef.current.shift() ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verbs, filter]);

  const next = useCallback(() => {
    if (queueRef.current.length === 0) {
      queueRef.current = buildQueue(current?.id ?? null);
    }
    setCurrent(queueRef.current.shift() ?? null);
  }, [buildQueue, current]);

  const requeueCurrent = useCallback(() => {
    if (!current) return;
    const insertAt = Math.min(3, queueRef.current.length);
    queueRef.current.splice(insertAt, 0, current);
  }, [current]);

  return { current, next, requeueCurrent };
}

// Mirrors recordResult() in app/app.js: updates seen/knew/missed counters,
// appends to history, and recomputes the SM-2 schedule for the verb.
export function recordResult(progress: Progress, verbId: string, knew: boolean): Progress {
  const existing: VerbProgress = progress[verbId] ?? { seen: 0, knew: 0, missed: 0, history: [] };
  const p: VerbProgress = {
    ...existing,
    seen: existing.seen + 1,
    knew: existing.knew + (knew ? 1 : 0),
    missed: existing.missed + (knew ? 0 : 1),
    history: [...existing.history, knew],
  };
  return { ...progress, [verbId]: { ...p, ...computeNextDue(p, knew) } };
}
