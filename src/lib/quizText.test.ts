import { describe, expect, it } from "vitest";
import { looksLikeCode } from "./quizText";

describe("looksLikeCode", () => {
  it.each(["CALCULATE(SUM(Sales[Amount]))", "[Email] = USERPRINCIPALNAME()", "VAR Total = SUM('Sales'[Amount])"])("reads as code: %s", (text) => {
    expect(looksLikeCode(text)).toBe(true);
  });

  it.each(["Un graphique en ruban (ribbon)", "La colonne [Status] est utilisée pour filtrer", "Use the [Status] column to filter", "VARCHAR(25)", "Import"])(
    "reads as a sentence: %s",
    (text) => {
      expect(looksLikeCode(text)).toBe(false);
    }
  );
});
