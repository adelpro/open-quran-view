import { useEffect, useState, type CSSProperties } from "react";
import { getSurah, type OrnamentAsset } from "../../core";

const useSurahName = (surahNumber?: number): string => {
  const [name, setName] = useState("");
  useEffect(() => {
    if (!surahNumber) {
      setName("");
      return;
    }
    let alive = true;
    getSurah(surahNumber)
      .then((surah) => {
        if (alive) setName(surah?.nameArabic ?? "");
      })
      .catch(() => {
        if (alive) setName("");
      });
    return () => {
      alive = false;
    };
  }, [surahNumber]);
  return name;
};

const slotStyle = (
  asset: OrnamentAsset,
  inset: number,
): CSSProperties => {
  const [width, height] = asset.viewBox;
  const [x, y, w, h] = asset.slot;
  const grow = (size: number) => size * (1 - inset * 2);
  return {
    position: "absolute",
    left: `${((x + w * inset) / width) * 100}%`,
    top: `${((y + h * inset) / height) * 100}%`,
    width: `${(grow(w) / width) * 100}%`,
    height: `${(grow(h) / height) * 100}%`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };
};

/**
 * An ayah end marker traced from a printed mushaf. The SVG carries a
 * transparent slot; the verse number is drawn into it, so the digits follow
 * the caller's numbering system instead of a baked glyph.
 */
export function AyahMarkerOrnament({
  asset,
  number,
  height,
  color,
}: {
  asset: OrnamentAsset;
  number: string;
  height: number;
  color: string;
}) {
  const [viewWidth, viewHeight] = asset.viewBox;
  const slotHeight = (asset.slot[3] / viewHeight) * height;
  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        width: height * (viewWidth / viewHeight),
        height,
        flexShrink: 0,
      }}
    >
      <img
        src={asset.url}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
        }}
      />
      <span
        dir="rtl"
        style={{
          ...slotStyle(asset, 0.06),
          color,
          fontSize: slotHeight * 0.78,
          lineHeight: 1,
          fontFamily: "inherit",
        }}
      >
        {number}
      </span>
    </span>
  );
}

/**
 * A surah-header ornament traced from a printed mushaf, with the surah name
 * drawn in its slot in the layout's own text face.
 */
export function SurahHeaderOrnament({
  asset,
  surahNumber,
  height,
  fontFamily,
  color,
}: {
  asset: OrnamentAsset;
  surahNumber?: number;
  height: number;
  fontFamily: string;
  color: string;
}) {
  const name = useSurahName(surahNumber);
  const viewHeight = asset.viewBox[1];
  const slotHeight = (asset.slot[3] / viewHeight) * height;
  return (
    <span
      style={{
        position: "relative",
        display: "block",
        width: "100%",
        height,
      }}
    >
      <img
        src={asset.url}
        alt=""
        aria-hidden="true"
        decoding="async"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
        }}
      />
      <span
        dir="rtl"
        style={{
          ...slotStyle(asset, 0.05),
          color,
          fontFamily,
          fontSize: slotHeight * 0.62,
          lineHeight: 1,
          whiteSpace: "nowrap",
        }}
      >
        {name}
      </span>
    </span>
  );
}
