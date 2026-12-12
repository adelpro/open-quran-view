import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { SurahHeader } from "../surah-header";

describe("SurahHeader", () => {
  it("draws the given family and code when there is no ornament asset", () => {
    const { getByText } = render(
      <SurahHeader
        styleId="no-such-style"
        surahNumber={2}
        height={40}
        fontFamily="SurahNameQul"
        code="surah-002"
      />,
    );
    expect(getByText("surah-002").style.fontFamily).toBe("SurahNameQul");
  });

  it("defaults to the legacy family and plain code", () => {
    const { getByText } = render(
      <SurahHeader styleId="no-such-style" surahNumber={1} height={40} />,
    );
    expect(getByText("surah001").style.fontFamily).toBe("SurahNameFont");
  });
});
