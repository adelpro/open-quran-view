import { describe, expect, it } from "vitest";
import { normalizeDigits, parsePageInput } from "../page-input";

describe("normalizeDigits", () => {
  it("maps Arabic-Indic and Eastern Arabic-Indic digits to ASCII", () => {
    expect(normalizeDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
    expect(normalizeDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(normalizeDigits("١٢abc")).toBe("12abc");
  });
});

describe("parsePageInput", () => {
  it("accepts a plain page number", () => {
    expect(parsePageInput("42", 604)).toEqual({ page: 42, error: null });
  });

  it("accepts Arabic-Indic digits and surrounding spaces", () => {
    expect(parsePageInput(" ٠٤٢ ", 604)).toEqual({ page: 42, error: null });
    expect(parsePageInput("۰۴۲", 604)).toEqual({ page: 42, error: null });
  });

  it("reports an empty field", () => {
    expect(parsePageInput("", 604)).toEqual({ page: null, error: "empty" });
    expect(parsePageInput("   ", 604)).toEqual({ page: null, error: "empty" });
  });

  it("rejects negatives and decimals as invalid", () => {
    expect(parsePageInput("-5", 604)).toEqual({ page: null, error: "invalid" });
    expect(parsePageInput("-0", 604)).toEqual({ page: null, error: "invalid" });
    expect(parsePageInput("4.2", 604)).toEqual({ page: null, error: "invalid" });
    expect(parsePageInput("abc", 604)).toEqual({ page: null, error: "invalid" });
  });

  it("reports zero and values past the last page as out of range", () => {
    expect(parsePageInput("0", 604)).toEqual({
      page: null,
      error: "outOfRange",
    });
    expect(parsePageInput("000", 604)).toEqual({
      page: null,
      error: "outOfRange",
    });
    expect(parsePageInput("605", 604)).toEqual({
      page: null,
      error: "outOfRange",
    });
  });
});
