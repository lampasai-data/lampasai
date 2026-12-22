import type { LocalizedText, Question } from "./types";

// Offline catalogue: names and descriptions only, used when the database
// can't be reached. It used to embed the whole question banks too, and the
// bundler shipped them in a public JavaScript file: anyone could read ~300
// questions with their answers and explanations, exam-only ones included,
// without an account. The banks live in the database only now (protected by
// RLS); the old TypeScript copies under src/data/ are no longer imported.

export type { Question, LocalizedText };

export interface CertificationDef {
  slug: "power-bi" | "snowflake";
  name: LocalizedText;
  description: LocalizedText;
}

export const CERTIFICATIONS: CertificationDef[] = [
  {
    slug: "power-bi",
    name: { fr: "Microsoft Power BI (PL-300)", en: "Microsoft Power BI (PL-300)" },
    description: {
      fr: "Entraînement à la certification Microsoft Power BI Data Analyst.",
      en: "Practice for the Microsoft Power BI Data Analyst certification.",
    },
  },
  {
    slug: "snowflake",
    name: { fr: "Snowflake SnowPro Core COF-C03", en: "Snowflake SnowPro Core COF-C03" },
    description: {
      fr: "Entraînement à la certification SnowPro Core COF-C03 de Snowflake.",
      en: "Practice for the Snowflake SnowPro Core COF-C03 certification.",
    },
  },
];

export function getCertification(slug: string) {
  return CERTIFICATIONS.find((c) => c.slug === slug);
}
