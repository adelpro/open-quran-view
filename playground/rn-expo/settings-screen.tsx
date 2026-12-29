import { StatusBar, View } from "react-native";
import {
  FieldGroup,
  Host,
  ListItem,
  Picker,
  RNHostView,
  Row,
  Switch,
  Text,
} from "@expo/ui";
import type {
  MaskStyle,
  MushafLayout,
  NumberingSystem,
  OrnamentChoice,
  SurahNameFontId,
} from "open-quran-view/view/rn";
import { FacePicker, HeaderPreview } from "./header-preview";

type Language = "en" | "ar";
type ThemeChoice = "light" | "dark" | "system";

export type SettingsOption = { value: string; label: string };

type Strings = {
  preview: string;
  headerFace: string;
  headerFaceHint: string;
  edition: string;
  font: string;
  ornaments: string;
  ahkam: string;
  tafsir: string;
  tafsirWordByWord: string;
  memorization: string;
  rangeHighlight: string;
  rangeOff: string;
  rangePage: string;
  hideMode: string;
  hideBottomHalf: string;
  maskStyle: string;
  maskBlank: string;
  maskUnderline: string;
  maskBlur: string;
  hideMarkers: string;
  theme: string;
  language: string;
  numbers: string;
  matchEdition: string;
  none: string;
  light: string;
  dark: string;
  system: string;
  printedFace: string;
  layoutDefault: string;
  qulAttribution: string;
};

type Props = {
  language: Language;
  theme: "light" | "dark";
  themeChoice: ThemeChoice;
  numbers: NumberingSystem;
  layout: MushafLayout;
  fontVariant?: string;
  defaultVariant?: string;
  ornament: OrnamentChoice;
  ahkam: boolean;
  surahNameFont: SurahNameFontId;
  surahNumber: number;
  perWord: boolean;
  rangeHighlight: "off" | "page";
  hideMode: "off" | "page" | "bottom-half";
  maskStyle: MaskStyle;
  hideAyahMarkers: boolean;
  strings: Strings;
  editionOptions: SettingsOption[];
  fontOptions: SettingsOption[];
  languageOptions: SettingsOption[];
  themeOptions: SettingsOption[];
  numberOptions: SettingsOption[];
  onLanguage: (value: Language) => void;
  onTheme: (value: ThemeChoice) => void;
  onNumbers: (value: NumberingSystem) => void;
  onLayout: (value: MushafLayout) => void;
  onFontVariant: (value: string) => void;
  onOrnament: (value: OrnamentChoice) => void;
  onAhkam: (value: boolean) => void;
  onSurahNameFont: (value: SurahNameFontId) => void;
  onPerWord: (value: boolean) => void;
  onRangeHighlight: (value: "off" | "page") => void;
  onHideMode: (value: "off" | "page" | "bottom-half") => void;
  onMaskStyle: (value: MaskStyle) => void;
  onHideAyahMarkers: (value: boolean) => void;
};

function PickerRow({
  label,
  value,
  options,
  supportingText,
  onChange,
}: {
  label: string;
  value: string;
  options: SettingsOption[];
  supportingText?: string;
  onChange: (value: string) => void;
}) {
  return (
    <ListItem supportingText={supportingText}>
      <Text>{label}</Text>
      <ListItem.Trailing>
        {/* Material's dropdown field fills its space and would squeeze the
            headline to one character; pin it so the label keeps the row. */}
        <Row style={{ width: 200 }}>
          <Picker
            selectedValue={value}
            onValueChange={onChange}
            accessibilityLabel={label}
          >
            {options.map((option) => (
              <Picker.Item
                key={option.value}
                label={option.label}
                value={option.value}
              />
            ))}
          </Picker>
        </Row>
      </ListItem.Trailing>
    </ListItem>
  );
}

export function SettingsScreen({
  language,
  theme,
  themeChoice,
  numbers,
  layout,
  fontVariant,
  defaultVariant,
  ornament,
  ahkam,
  surahNameFont,
  surahNumber,
  perWord,
  rangeHighlight,
  hideMode,
  maskStyle,
  hideAyahMarkers,
  strings,
  editionOptions,
  fontOptions,
  languageOptions,
  themeOptions,
  numberOptions,
  onLanguage,
  onTheme,
  onNumbers,
  onLayout,
  onFontVariant,
  onOrnament,
  onAhkam,
  onSurahNameFont,
  onPerWord,
  onRangeHighlight,
  onHideMode,
  onMaskStyle,
  onHideAyahMarkers,
}: Props) {
  const inset = (StatusBar.currentHeight ?? 0) + 8;
  const selectedFont = fontOptions.some(
    (option) => option.value === fontVariant,
  )
    ? (fontVariant as string)
    : (fontOptions[0]?.value ?? "");

  return (
    <View
      style={{
        flex: 1,
        paddingTop: inset,
        backgroundColor: theme === "dark" ? "#1a1a2e" : "#faf9f6",
      }}
    >
      <Host
        style={{ flex: 1 }}
        colorScheme={theme}
        seedColor="#25313d"
        layoutDirection={language === "ar" ? "rightToLeft" : "leftToRight"}
      >
      <FieldGroup>
        <FieldGroup.Section title={strings.preview}>
          <RNHostView style={{ height: 96 }}>
            <HeaderPreview
              value={surahNameFont}
              surahNumber={surahNumber}
              theme={theme}
            />
          </RNHostView>
        </FieldGroup.Section>

        <FieldGroup.Section title={strings.headerFace}>
          <RNHostView style={{ height: 168 }}>
            <FacePicker
              value={surahNameFont}
              onChange={onSurahNameFont}
              theme={theme}
            />
          </RNHostView>
          <FieldGroup.SectionFooter>
            <Text>{strings.headerFaceHint}</Text>
          </FieldGroup.SectionFooter>
        </FieldGroup.Section>

        <FieldGroup.Section title={strings.edition}>
          <PickerRow
            label={strings.edition}
            value={layout}
            options={editionOptions}
            onChange={(value) => onLayout(value as MushafLayout)}
          />
          {fontOptions.length > 0 ? (
            <PickerRow
              label={strings.font}
              value={selectedFont}
              options={fontOptions}
              supportingText={
                selectedFont === defaultVariant ? strings.layoutDefault : undefined
              }
              onChange={onFontVariant}
            />
          ) : (
            <ListItem supportingText={strings.printedFace}>
              <Text>{strings.font}</Text>
            </ListItem>
          )}
          <PickerRow
            label={strings.ornaments}
            value={ornament}
            options={[
              { value: "auto", label: strings.matchEdition },
              { value: "none", label: strings.none },
            ]}
            onChange={(value) => onOrnament(value as OrnamentChoice)}
          />
          <ListItem>
            <Text>{strings.ahkam}</Text>
            <ListItem.Trailing>
              <Switch value={ahkam} onValueChange={onAhkam} />
            </ListItem.Trailing>
          </ListItem>
        </FieldGroup.Section>

        <FieldGroup.Section title={strings.tafsir}>
          <ListItem>
            <Text>{strings.tafsirWordByWord}</Text>
            <ListItem.Trailing>
              <Switch value={perWord} onValueChange={onPerWord} />
            </ListItem.Trailing>
          </ListItem>
        </FieldGroup.Section>

        <FieldGroup.Section title={strings.memorization}>
          <PickerRow
            label={strings.rangeHighlight}
            value={rangeHighlight}
            options={[
              { value: "off", label: strings.rangeOff },
              { value: "page", label: strings.rangePage },
            ]}
            onChange={(value) => onRangeHighlight(value as "off" | "page")}
          />
          <PickerRow
            label={strings.hideMode}
            value={hideMode}
            options={[
              { value: "off", label: strings.rangeOff },
              { value: "page", label: strings.rangePage },
              { value: "bottom-half", label: strings.hideBottomHalf },
            ]}
            onChange={(value) =>
              onHideMode(value as "off" | "page" | "bottom-half")
            }
          />
          <PickerRow
            label={strings.maskStyle}
            value={maskStyle}
            options={[
              { value: "blank", label: strings.maskBlank },
              { value: "underline", label: strings.maskUnderline },
              { value: "blur", label: strings.maskBlur },
            ]}
            onChange={(value) => onMaskStyle(value as MaskStyle)}
          />
          <ListItem>
            <Text>{strings.hideMarkers}</Text>
            <ListItem.Trailing>
              <Switch
                value={hideAyahMarkers}
                onValueChange={onHideAyahMarkers}
              />
            </ListItem.Trailing>
          </ListItem>
        </FieldGroup.Section>

        <FieldGroup.Section title={strings.theme}>
          <PickerRow
            label={strings.theme}
            value={themeChoice}
            options={themeOptions}
            onChange={(value) => onTheme(value as ThemeChoice)}
          />
          <PickerRow
            label={strings.language}
            value={language}
            options={languageOptions}
            onChange={(value) => onLanguage(value as Language)}
          />
          <PickerRow
            label={strings.numbers}
            value={numbers}
            options={numberOptions}
            onChange={(value) => onNumbers(value as NumberingSystem)}
          />
        </FieldGroup.Section>

        <FieldGroup.Section>
          <FieldGroup.SectionFooter>
            <Text>{strings.qulAttribution}</Text>
          </FieldGroup.SectionFooter>
        </FieldGroup.Section>
        </FieldGroup>
      </Host>
    </View>
  );
}
