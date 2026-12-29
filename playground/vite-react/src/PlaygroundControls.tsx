import { listOrnamentStyles, listSurahNameFonts } from "open-quran-view/core";
import type {
  MushafLayout,
  NumberingSystem,
  OrnamentChoice,
  SurahNameFontId,
} from "open-quran-view/view/react";

export const NUMBER_OPTIONS: { value: NumberingSystem; label: string }[] = [
  { value: "auto", label: "حسب النظام" },
  { value: "latn", label: "أرقام لاتينية (123)" },
  { value: "arab", label: "أرقام عربية (١٢٣)" },
];

export const MUSHAF_OPTIONS: { value: MushafLayout; label: string }[] = [
  { value: "hafs-tanzil-unicode", label: "حفص (التجويد)" },
  { value: "hafs-madani-unicode", label: "حفص (صفحة مطبوعة)" },
  { value: "warsh-azraq-qud-unicode", label: "ورش (التجويد)" },
  { value: "warsh-azraq-madani-unicode", label: "ورش (صفحة مطبوعة)" },
  { value: "qalun-madani-unicode", label: "قالون (صفحة مطبوعة)" },
  { value: "duri-madani-unicode", label: "الدوري (صفحة مطبوعة)" },
  { value: "susi-madani-unicode", label: "السوسي (صفحة مطبوعة)" },
  { value: "shubah-madani-unicode", label: "شعبة (صفحة مطبوعة)" },
  { value: "bazzi-madani-unicode", label: "البزي (صفحة مطبوعة)" },
];

const ORNAMENT_LABELS: Record<string, string> = {
  "mushaf-hafs-madinah-mumtaza": "المدينة (ممتازة)",
  "mushaf-hafs-madinah-kabir": "المدينة (كبير)",
  "mushaf-hafs-adi": "حفص (العادي)",
  "mushaf-warsh": "ورش",
  "mushaf-qalon": "قالون",
  "mushaf-douri": "الدوري",
  "mushaf-sousi": "السوسي",
  "mushaf-shubah": "شعبة",
};

const HEADER_FONT_OPTIONS: { value: SurahNameFontId; label: string }[] =
  listSurahNameFonts().map((font) => ({ value: font.id, label: font.label }));

export const PADDING_OPTIONS = [
  { value: "0.05", label: "قياسي 5%" },
  { value: "0", label: "بدون 0%" },
  { value: "0.1", label: "10%" },
];

export const SCALE_OPTIONS = [
  { value: "auto", label: "تلقائي" },
  { value: "0", label: "0" },
  { value: "0.5", label: "0.5" },
  { value: "0.75", label: "0.75" },
  { value: "1", label: "1" },
];

export const RANGE_HIGHLIGHT_OPTIONS = [
  { value: "off", label: "إيقاف" },
  { value: "page", label: "كامل الصفحة" },
  { value: "first3", label: "أول ٣ آيات" },
] as const;

export const HIDE_MODE_OPTIONS = [
  { value: "off", label: "إيقاف" },
  { value: "page", label: "كامل الصفحة" },
  { value: "bottom-half", label: "النصف السفلي" },
  { value: "first3", label: "أول ٣ آيات" },
] as const;

export const MASK_STYLE_OPTIONS = [
  { value: "blank", label: "فراغ" },
  { value: "underline", label: "تسطير" },
  { value: "blur", label: "تمويه" },
] as const;

export type PlaygroundControlsProps = {
  theme: "light" | "dark";
  mushafLayout: MushafLayout;
  setMushafLayout: (value: MushafLayout) => void;
  fontVariant: string | undefined;
  setFontVariant: (value: string | undefined) => void;
  selectedVariant: string | undefined;
  fontOptions: readonly { id: string; label: string }[];
  ornamentStyle: OrnamentChoice;
  setOrnamentStyle: (value: OrnamentChoice) => void;
  numberingSystem: NumberingSystem;
  setNumberingSystem: (value: NumberingSystem) => void;
  ahkam: boolean;
  setAhkam: (value: boolean) => void;
  surahNameFont: SurahNameFontId;
  setSurahNameFont: (value: SurahNameFontId) => void;
  verticalPadding: string;
  setVerticalPadding: (value: string) => void;
  fitScaleOption: string;
  setFitScaleOption: (value: string) => void;
  measuredFitScale: number | null;
  controlledSelection: boolean;
  setControlledSelection: (value: boolean) => void;
  selectedWordId: number | null;
  clearSelection: () => void;
  customBackground: string;
  setCustomBackground: (value: string) => void;
  lastWordEvent: string;
  rangeHighlight: "off" | "page" | "first3";
  setRangeHighlight: (value: "off" | "page" | "first3") => void;
  hideMode: "off" | "page" | "bottom-half" | "first3";
  setHideMode: (value: "off" | "page" | "bottom-half" | "first3") => void;
  maskStyle: "blank" | "underline" | "blur";
  setMaskStyle: (value: "blank" | "underline" | "blur") => void;
  hideAyahMarkers: boolean;
  setHideAyahMarkers: (value: boolean) => void;
  resetReveals: () => void;
  themeToggle: () => void;
  onAfterChange?: () => void;
};

export function PlaygroundControls({
  theme,
  mushafLayout,
  setMushafLayout,
  setFontVariant,
  selectedVariant,
  fontOptions,
  ornamentStyle,
  setOrnamentStyle,
  numberingSystem,
  setNumberingSystem,
  ahkam,
  setAhkam,
  surahNameFont,
  setSurahNameFont,
  verticalPadding,
  setVerticalPadding,
  fitScaleOption,
  setFitScaleOption,
  measuredFitScale,
  controlledSelection,
  setControlledSelection,
  selectedWordId,
  clearSelection,
  customBackground,
  setCustomBackground,
  lastWordEvent,
  rangeHighlight,
  setRangeHighlight,
  hideMode,
  setHideMode,
  maskStyle,
  setMaskStyle,
  hideAyahMarkers,
  setHideAyahMarkers,
  resetReveals,
  themeToggle,
  onAfterChange,
}: PlaygroundControlsProps) {
  const after = () => onAfterChange?.();
  return (
    <>
      <label className="field">
        <span className="field-label">الطبعة</span>
        <select
          dir="auto"
          value={mushafLayout}
          onChange={(e) => {
            setMushafLayout(e.target.value as MushafLayout);
            setFontVariant(undefined);
            after();
          }}
          className={`select ${theme}`}
        >
          {MUSHAF_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">الخط</span>
        <select
          dir="ltr"
          value={selectedVariant ?? ""}
          onChange={(e) => {
            setFontVariant(e.target.value);
            after();
          }}
          className={`select ${theme}`}
          title="خط نص الكلمات"
        >
          {fontOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">الزخرفة</span>
        <select
          dir="auto"
          value={ornamentStyle}
          onChange={(e) => {
            setOrnamentStyle(e.target.value as OrnamentChoice);
            after();
          }}
          className={`select ${theme}`}
          title="مجموعة الزخارف"
        >
          <option value="auto">مطابق للتخطيط</option>
          <option value="none">دون</option>
          {listOrnamentStyles().map((style) => (
            <option key={style.id} value={style.id}>
              {ORNAMENT_LABELS[style.id] ?? style.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">الأرقام</span>
        <select
          dir="auto"
          value={numberingSystem}
          onChange={(e) => {
            setNumberingSystem(e.target.value as NumberingSystem);
            after();
          }}
          className={`select ${theme}`}
          title="أرقام الآيات"
        >
          {NUMBER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">خط اسم السورة</span>
        <select
          className={`select ${theme}`}
          value={surahNameFont}
          onChange={(e) => {
            setSurahNameFont(e.target.value as SurahNameFontId);
            after();
          }}
        >
          {HEADER_FONT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field toggle-field">
        <span className="field-label">الأحكام</span>
        <span className={`checkbox-control ${theme}`}>
          <input
            type="checkbox"
            checked={ahkam}
            onChange={(e) => {
              setAhkam(e.target.checked);
              after();
            }}
          />
          <span>تلوين الأحكام</span>
        </span>
      </label>
      <label className="field">
        <span className="field-label">الحشو الرأسي</span>
        <select
          className={`select ${theme}`}
          value={verticalPadding}
          onChange={(e) => {
            setVerticalPadding(e.target.value);
            after();
          }}
        >
          {PADDING_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">
          مقياس الرسم ({measuredFitScale !== null ? measuredFitScale.toFixed(3) : "—"})
        </span>
        <select
          className={`select ${theme}`}
          value={fitScaleOption}
          onChange={(e) => {
            setFitScaleOption(e.target.value);
            after();
          }}
        >
          {SCALE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span className="field-label">
          التحديد ({controlledSelection ? String(selectedWordId) : "تلقائي"})
        </span>
        <span className={`control-inline ${theme}`}>
          <label className="checkbox-control compact">
            <input
              type="checkbox"
              checked={controlledSelection}
              onChange={(e) => {
                setControlledSelection(e.target.checked);
                after();
              }}
            />
            <span>محكوم</span>
          </label>
          <button
            type="button"
            className={`control-btn ${theme}`}
            onClick={() => {
              clearSelection();
              after();
            }}
          >
            مسح
          </button>
        </span>
      </div>
      <label className="field">
        <span className="field-label">الخلفية</span>
        <span className={`color-control ${theme}`}>
          <input
            type="color"
            value={customBackground || "#fafafa"}
            onChange={(e) => {
              setCustomBackground(e.target.value);
              after();
            }}
            aria-label="لون الخلفية"
          />
          {customBackground ? (
            <button
              type="button"
              className={`control-btn ${theme}`}
              onClick={() => {
                setCustomBackground("");
                after();
              }}
            >
              افتراضي
            </button>
          ) : null}
        </span>
      </label>
      <div className="field">
        <span className="field-label">آخر كلمة (اضغط مطولًا 500ms)</span>
        <span className={`status-readout ${theme}`} title={lastWordEvent || "—"}>
          {lastWordEvent || "—"}
        </span>
      </div>
      <label className="field">
        <span className="field-label">تظليل النطاق</span>
        <select
          className={`select ${theme}`}
          value={rangeHighlight}
          onChange={(e) => {
            setRangeHighlight(e.target.value as "off" | "page" | "first3");
            after();
          }}
        >
          {RANGE_HIGHLIGHT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">إخفاء (للحفظ)</span>
        <select
          className={`select ${theme}`}
          value={hideMode}
          onChange={(e) => {
            setHideMode(
              e.target.value as "off" | "page" | "bottom-half" | "first3",
            );
            after();
          }}
        >
          {HIDE_MODE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">نمط الإخفاء</span>
        <select
          className={`select ${theme}`}
          value={maskStyle}
          onChange={(e) => {
            setMaskStyle(e.target.value as "blank" | "underline" | "blur");
            after();
          }}
        >
          {MASK_STYLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span className="field-label">أدوات الحفظ</span>
        <span className={`control-inline ${theme}`}>
          <label className="checkbox-control compact">
            <input
              type="checkbox"
              checked={hideAyahMarkers}
              onChange={(e) => {
                setHideAyahMarkers(e.target.checked);
                after();
              }}
            />
            <span>إخفاء الأرقام</span>
          </label>
          <button
            type="button"
            className={`control-btn ${theme}`}
            onClick={() => {
              resetReveals();
              after();
            }}
          >
            إعادة الإخفاء
          </button>
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          themeToggle();
          after();
        }}
        className={`theme-btn ${theme}`}
        title={
          theme === "light"
            ? "التبديل إلى الوضع الداكن"
            : "التبديل إلى الوضع الفاتح"
        }
      >
        {theme === "light" ? (
          <svg
            className="icon"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#1a1a2e"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        ) : (
          <svg
            className="icon"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#6366f1"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
        )}
      </button>
    </>
  );
}