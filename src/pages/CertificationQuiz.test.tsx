import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Question } from "../data/types";
import { LanguageProvider } from "../i18n";
import CertificationQuiz from "./CertificationQuiz";

// Who is visiting, and what the database would answer.
const visitor = vi.hoisted(() => ({
  user: null as { id: string } | null,
  plan: "free",
  purchases: [] as string[],
  questions: [] as unknown[],
}));
const db = vi.hoisted(() => ({ recordAttempt: vi.fn(), recordExamResult: vi.fn(async () => true) }));
const auth = vi.hoisted(() => ({ openUpgradeModal: vi.fn(), openAuthModalForUpgrade: vi.fn() }));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    ready: true,
    profileReady: true,
    user: visitor.user,
    profile: visitor.user ? { first_name: "Test", avatar_url: null, plan: visitor.plan } : null,
    purchasesVersion: 0,
    ...auth,
  }),
}));
vi.mock("../lib/quizData", async (original) => ({
  ...(await original<object>()),
  ...db,
  loadQuestions: async () => ({ id: "cert", name: { fr: "PL-300", en: "PL-300" }, description: { fr: "", en: "" }, questions: visitor.questions }),
  getPurchasedCertificationIds: async () => new Map(visitor.purchases.map((id) => [id, { expiresAt: "2999-01-01", pdfAllowed: true }])),
  getMyCertificationRank: async () => null,
}));
vi.mock("../components/AuthPanel", () => ({ default: () => null }));
vi.mock("../components/ProUpsell", () => ({ default: () => null }));

const text = (s: string) => ({ fr: s, en: s });
const choice = (n: number, more: Partial<Question> = {}): Question => ({
  id: `q${n}`,
  question: text(`Question numéro ${n}`),
  options: [text("Bonne"), text("Mauvaise")],
  correctIndexes: [0],
  explanation: text("Parce que."),
  ...more,
});
const matching: Question = {
  id: "m",
  type: "match",
  question: text("Associer"),
  pool: [text("Élément A"), text("Élément B")],
  targets: [
    { label: text("Cible 1"), correctPoolIndex: 0 },
    { label: text("Cible 2"), correctPoolIndex: 1 },
  ],
};

const user = { id: "user" };
const tick = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
const button = (name: RegExp) => screen.getByRole("button", { name });
const click = async (target: HTMLElement) => {
  fireEvent.click(target);
  await tick(1000);
};

async function open(url = "/formations/power-bi") {
  cleanup();
  render(
    <MemoryRouter initialEntries={[url]}>
      <LanguageProvider>
        <Routes>
          <Route path="/formations/:slug" element={<CertificationQuiz />} />
        </Routes>
      </LanguageProvider>
    </MemoryRouter>
  );
  await tick(50);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  sessionStorage.clear();
  localStorage.setItem("lang", "fr");
  Object.assign(visitor, { user: null, plan: "free", purchases: [], questions: [choice(1), choice(2)] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("keeps the exam locked for a visitor and for a member without access", async () => {
  await open();
  expect(screen.queryByRole("button", { name: /Démarrer l'examen/ })).toBeNull();

  visitor.user = user;
  await open();
  expect(screen.queryByRole("button", { name: /Démarrer l'examen/ })).toBeNull();
});

it.each([
  ["a purchase", { purchases: ["cert"] }],
  ["the Pro plan", { plan: "pro" }],
])("opens the exam to a member with %s", async (_, access) => {
  Object.assign(visitor, { user, ...access });
  await open();
  expect(button(/Démarrer l'examen/)).toBeTruthy();
});

it("does not open the exam with the purchase of another certification", async () => {
  Object.assign(visitor, { user, purchases: ["other"] });
  await open();
  expect(screen.queryByRole("button", { name: /Démarrer l'examen/ })).toBeNull();
});

it("records every answer and the exam result once", async () => {
  Object.assign(visitor, { user, purchases: ["cert"] });
  await open();
  await click(button(/Démarrer l'examen/));
  await click(button(/Bonne/));
  await click(button(/Suivante/));
  await click(button(/Mauvaise/));

  expect(db.recordAttempt.mock.calls.map((c) => c[2])).toEqual([true, false]);
  expect(db.recordExamResult.mock.calls).toEqual([["user", "cert", 1, 2, 5]]);
});

it("offers to resume the run after a refresh, answers included", async () => {
  Object.assign(visitor, { user, purchases: ["cert"] });
  await open();
  await click(button(/Démarrer l'examen/));
  await click(button(/Bonne/));

  await open();
  await click(button(/Reprendre/));
  expect(screen.getByText("1 réponse donnée sur 2")).toBeTruthy();
  expect((button(/Mauvaise/) as HTMLButtonElement).disabled).toBe(true);
});

it("keeps the time left of a paused exam after a refresh", async () => {
  Object.assign(visitor, { user, purchases: ["cert"] });
  await open();
  await click(button(/Démarrer l'examen/));
  await click(button(/chrono/i));
  await tick(9000);
  await click(button(/pause/i));
  const left = screen.getByTitle(/temps restant/i).textContent;
  expect(left).toBe("1:50");

  await open();
  await click(button(/Reprendre/));
  expect(screen.getByTitle(/temps restant/i).textContent).toBe(left);
  await click(button(/Reprendre/));
  await tick(3000);
  // Still in the exam: it used to end the moment the countdown was resumed.
  expect(button(/Terminer l'examen/)).toBeTruthy();
});

it("shows the time spent in an exam only if the countdown was started", async () => {
  Object.assign(visitor, { user, purchases: ["cert"] });
  await open();
  await click(button(/Démarrer l'examen/));
  await tick(30000);
  await click(button(/Terminer l'examen/));
  expect(screen.queryByText("Temps total")).toBeNull();

  await click(button(/Recommencer/));
  await tick(30000);
  await click(button(/chrono/i));
  await tick(5000);
  // Neither the time before the countdown nor the pause counts (a click
  // itself takes one second here).
  await click(button(/pause/i));
  await tick(20000);
  await click(button(/Reprendre/));
  await tick(2000);
  await click(button(/Terminer l'examen/));
  expect(screen.getByText("Temps total").previousElementSibling?.textContent).toBe("0:09");
});

it("starts again with a blank answer when the same question comes first", async () => {
  Object.assign(visitor, { user, purchases: ["cert"], questions: [matching] });
  await open();
  await click(button(/Démarrer l'examen/));
  await click(button(/^Élément A$/));
  await click(screen.getByText("Cible 1"));
  expect(screen.queryByRole("button", { name: /^Élément A$/ })).toBeNull();

  await click(button(/Terminer l'examen/));
  await click(button(/Recommencer/));
  expect(button(/^Élément A$/)).toBeTruthy();
});

it("opens the settings on the rubric of the revise link", async () => {
  Object.assign(visitor, {
    user,
    purchases: ["cert"],
    questions: [choice(1, { domain: "model-data" }), choice(2, { domain: "prepare-data" })],
  });
  await open();
  await click(button(/Démarrer l'examen/));
  await click(button(/Mauvaise/));
  await click(button(/Terminer l'examen/));
  const link = screen.getByRole("link", { name: /Réviser/ });
  const domain = new URLSearchParams(link.getAttribute("href")!.split("?")[1]).get("domain");
  await click(link);

  await click(button(/Démarrer l'examen/));
  expect(screen.getByText("0 réponse donnée sur 1")).toBeTruthy();
  const only = visitor.questions.findIndex((q) => (q as Question).domain === domain) + 1;
  expect(screen.getByText(`Question numéro ${only}`)).toBeTruthy();
});
