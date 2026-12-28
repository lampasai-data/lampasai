import { useEffect, useRef, useState } from "react";
import { EXAM_SECONDS_PER_QUESTION, type PersistedRun, type QuizMode } from "../lib/quizRun";

/**
 * The two clocks of a run: the time spent and the exam countdown, started only
 * if the person wants it. In an exam the time spent is that of the countdown:
 * `timed` is false, and nothing is shown, if it was never started. `finished`
 * is true once every question is answered, or the exam is ended or out of time.
 */
export function useExamClock({
  mode,
  allAnswered,
  runSize,
}: {
  mode: QuizMode | null;
  allAnswered: boolean;
  runSize: number;
}) {
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number>(Date.now());
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [ended, setEnded] = useState(false);
  const [paused, setPaused] = useState(false);
  const finished = allAnswered || ended;

  useEffect(() => {
    if (finished || mode === null || (mode === "exam" && paused)) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [finished, mode, paused]);

  useEffect(() => {
    if (mode !== "exam" || finished || !endsAt || paused) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) setEnded(true);
    }, 1000);
    return () => clearInterval(id);
  }, [mode, endsAt, finished, paused]);

  const duration = runSize * EXAM_SECONDS_PER_QUESTION;

  const restartElapsed = () => {
    startedAt.current = Date.now();
    setElapsed(0);
  };

  return {
    elapsed,
    timed: mode !== "exam" || endsAt !== null,
    endsAt,
    remaining,
    ended,
    paused,
    finished,

    start() {
      restartElapsed();
      setEndsAt(Date.now() + duration * 1000);
      setRemaining(duration);
      setPaused(false);
    },

    // Pausing just stops the countdown; resuming re-anchors its end on the
    // frozen time left, so it picks up exactly where it stopped.
    togglePause() {
      if (paused) {
        setEndsAt(Date.now() + remaining * 1000);
        startedAt.current = Date.now() - elapsed * 1000;
        setPaused(false);
      } else {
        setPaused(true);
      }
    },

    restart() {
      restartElapsed();
      setRemaining(duration);
      if (!paused) setEndsAt(Date.now() + duration * 1000);
    },

    end() {
      setEnded(true);
    },

    /** Back to zero for a new run of `size` questions, countdown not started. */
    reset(size: number) {
      restartElapsed();
      setEndsAt(null);
      setRemaining(size * EXAM_SECONDS_PER_QUESTION);
      setEnded(false);
      setPaused(false);
    },

    restore(saved: PersistedRun) {
      startedAt.current = Date.now() - saved.elapsed * 1000;
      setElapsed(saved.elapsed);
      setEndsAt(saved.examEndsAt);
      // Without it a countdown reloaded while paused resumed at zero, which
      // ended the exam on the spot.
      setRemaining(saved.examRemaining ?? saved.queue.length * EXAM_SECONDS_PER_QUESTION);
      setEnded(saved.examEnded);
      setPaused(saved.examPaused);
    },
  };
}
