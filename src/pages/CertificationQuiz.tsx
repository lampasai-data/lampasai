import { AnimatePresence, motion } from "motion/react";
import { useParams } from "react-router-dom";
import BackLink from "../components/BackLink";
import ExamSetup from "../components/quiz/ExamSetup";
import ModeSelect from "../components/quiz/ModeSelect";
import QuestionCard from "../components/quiz/QuestionCard";
import QuizResult from "../components/quiz/QuizResult";
import RunHeader from "../components/quiz/RunHeader";
import { useQuizRun } from "../hooks/useQuizRun";
import { useLanguage } from "../i18n";
import { certificationsPath } from "../lib/localePath";

/**
 * Training and exam on a certification. This page only chooses the screen: the
 * run is in hooks/useQuizRun.ts, its rules in lib/quizRun.ts and the screens
 * in components/quiz.
 */
export default function CertificationQuiz() {
  const { slug = "" } = useParams();
  const { lang } = useLanguage();
  const run = useQuizRun(slug);
  const { mode, question } = run;

  if (run.loading) {
    return <section className="mx-auto max-w-3xl px-6 pt-10 pb-24 text-muted">Chargement…</section>;
  }
  if (mode === null) return run.setupOpen ? <ExamSetup run={run} /> : <ModeSelect run={run} />;
  if (run.finished || !question) return <QuizResult run={run} mode={mode} />;

  return (
    <section className="quiz-cursors mx-auto max-w-4xl px-6 pt-4 pb-24">
      <BackLink to={certificationsPath(lang)} label={run.backLabel} />
      <RunHeader run={run} mode={mode} />
      <AnimatePresence mode="wait">
        <motion.div
          key={run.qIndex}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          // pointerEvents: "none" during exit so a click that lands in the
          // ~0.25s window while the outgoing card is still fading out can't
          // hit its (about to be stale) buttons - e.g. rapidly clicking
          // "Passer" again right as the previous click's exit animation
          // starts, which otherwise can silently do nothing.
          exit={{ opacity: 0, x: -24, pointerEvents: "none" }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="mt-5 rounded-2xl border border-black/8 bg-white p-7 pt-3 shadow-[0_1px_2px_rgba(20,20,43,0.04),0_8px_24px_-12px_rgba(20,20,43,0.12)] sm:p-8 sm:pt-4"
        >
          <QuestionCard run={{ ...run, question }} />
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
