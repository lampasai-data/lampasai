import { useEffect, useRef, useState } from "react";
import { claimPodium } from "../lib/podium";
import { getMyCertificationRank, recordExamResult } from "../lib/quizData";
import type { QuizMode } from "../lib/quizRun";

/**
 * Records the score once, the first time an exam run finishes, so it counts
 * toward the certification's monthly leaderboard - whether or not the timer
 * was started. Returns the podium place just reached (1-3), to congratulate.
 */
export function useExamResult({
  certId,
  userId,
  mode,
  finished,
  score,
  points,
  runSize,
}: {
  certId: string | undefined;
  userId: string | undefined;
  mode: QuizMode | null;
  finished: boolean;
  score: number;
  points: number;
  runSize: number;
}) {
  const recorded = useRef(false);
  const [podiumRank, setPodiumRank] = useState<number | null>(null);

  useEffect(() => {
    if (!certId || !userId || mode !== "exam" || !finished || recorded.current) return;
    recorded.current = true;
    recordExamResult(userId, certId, score, runSize, points).then(async (ok) => {
      if (!ok) return;
      // Once the run counts, is the person on this month's podium?
      const rank = await getMyCertificationRank(certId, "month");
      if (rank !== null && rank <= 3 && claimPodium(userId, certId, rank)) setPodiumRank(rank);
    });
  }, [certId, userId, mode, finished, score, points, runSize]);

  // The congratulation fades away by itself.
  useEffect(() => {
    if (podiumRank === null) return;
    const timer = setTimeout(() => setPodiumRank(null), 14000);
    return () => clearTimeout(timer);
  }, [podiumRank]);

  return {
    podiumRank,
    closePodium: () => setPodiumRank(null),
    /** A new exam starts: its result will have to be recorded too. */
    expectNewResult() {
      recorded.current = false;
    },
  };
}
