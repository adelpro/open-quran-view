import { useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  OpenQuranViewRN,
  defaultFontVariant,
  listFontVariants,
  type MushafLayout,
  type OrnamentChoice,
} from "open-quran-view/view/rn";

const EDITIONS: { id: MushafLayout; label: string }[] = [
  { id: "hafs-tanzil-unicode", label: "Hafs (ahkam)" },
  { id: "hafs-madani-unicode", label: "Hafs (printed page)" },
  { id: "warsh-azraq-qud-unicode", label: "Warsh (ahkam)" },
  { id: "warsh-azraq-madani-unicode", label: "Warsh (printed page)" },
];

const LAST_PAGE = 604;
const INK = "#1c1917";
const MUTED = "#78716c";
const HAIRLINE = "#e7e5e4";
const SURFACE = "#fafaf9";
const BAR = "#f5f5f4";

const clampPage = (value: number) => Math.max(1, Math.min(LAST_PAGE, value));

type PageButtonProps = {
  label: string;
  glyph: string;
  disabled: boolean;
  onPress: () => void;
};

function PageButton({ label, glyph, disabled, onPress }: PageButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 36,
        height: 34,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#d6d3d1",
        backgroundColor: SURFACE,
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      <Text style={{ fontSize: 20, lineHeight: 22, color: "#292524" }}>
        {glyph}
      </Text>
    </Pressable>
  );
}

type RowProps = {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
};

function Row({ label, detail, selected, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 40,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 7,
        borderBottomWidth: 1,
        borderBottomColor: HAIRLINE,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text
          style={{
            fontSize: 14,
            color: "#292524",
            fontWeight: selected ? "600" : "400",
          }}
        >
          {label}
        </Text>
        {detail ? (
          <Text style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>
            {detail}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          borderWidth: selected ? 5 : 1,
          borderColor: selected ? INK : "#d6d3d1",
        }}
      />
    </Pressable>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={{ marginTop: 14 }}>
      <Text
        style={{
          fontSize: 11,
          letterSpacing: 1.1,
          textTransform: "uppercase",
          color: MUTED,
          marginBottom: 2,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function ThemeChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 34,
        justifyContent: "center",
        paddingHorizontal: 14,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: active ? INK : "#d6d3d1",
        backgroundColor: active ? INK : "transparent",
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          fontSize: 13,
          fontWeight: active ? "600" : "500",
          color: active ? "#fafaf9" : "#44403c",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState<MushafLayout>("hafs-tanzil-unicode");
  const [fontVariant, setFontVariant] = useState<string | undefined>(undefined);
  const [ornament, setOrnament] = useState<OrnamentChoice>("auto");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pageDraft, setPageDraft] = useState("1");

  const fontOptions = listFontVariants(layout);
  const selectedVariant = fontVariant ?? defaultFontVariant(layout);
  const editionLabel =
    EDITIONS.find((edition) => edition.id === layout)?.label ?? layout;

  const step = (delta: number) =>
    setPage((current) => clampPage(current + delta));

  const selectLayout = (id: MushafLayout) => {
    setLayout(id);
    setFontVariant(undefined);
  };

  const openSettings = () => {
    setPageDraft(String(page));
    setSettingsOpen(true);
  };

  const commitPage = () => {
    const parsed = Number.parseInt(pageDraft, 10);
    const next = Number.isFinite(parsed) ? clampPage(parsed) : page;
    setPage(next);
    setPageDraft(String(next));
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme === "dark" ? "#1a1a2e" : SURFACE }}>
      <OpenQuranViewRN
        page={page}
        theme={theme}
        mushafLayout={layout}
        fontVariant={selectedVariant}
        ornamentStyle={ornament}
      />

      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderTopWidth: 1,
          borderTopColor: HAIRLINE,
          backgroundColor: BAR,
        }}
      >
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontSize: 11, color: MUTED, letterSpacing: 0.3 }}>
            Page {page} of {LAST_PAGE}
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontSize: 13, color: "#292524", fontWeight: "500" }}
          >
            {editionLabel}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          onPress={openSettings}
          style={({ pressed }) => ({
            height: 34,
            justifyContent: "center",
            paddingHorizontal: 14,
            borderRadius: 8,
            backgroundColor: INK,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: "#fafaf9" }}>
            Settings
          </Text>
        </Pressable>
        <View style={{ flexDirection: "row", gap: 6, marginLeft: 8 }}>
          <PageButton
            label="Previous page"
            glyph="‹"
            disabled={page <= 1}
            onPress={() => step(-1)}
          />
          <PageButton
            label="Next page"
            glyph="›"
            disabled={page >= LAST_PAGE}
            onPress={() => step(1)}
          />
        </View>
      </View>

      <Modal
        visible={settingsOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <Pressable
            accessibilityLabel="Close settings"
            onPress={() => setSettingsOpen(false)}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              backgroundColor: "rgba(28, 25, 23, 0.4)",
            }}
          />
          <View
            style={{
              maxHeight: "85%",
              backgroundColor: SURFACE,
              borderTopLeftRadius: 18,
              borderTopRightRadius: 18,
              paddingHorizontal: 16,
              paddingTop: 14,
              paddingBottom: 20,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "600", color: INK }}>
                Settings
              </Text>
              <Text style={{ fontSize: 12, color: MUTED }}>
                {page} / {LAST_PAGE}
              </Text>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 6 }}>
              <Section title="Edition">
                {EDITIONS.map((edition) => (
                  <Row
                    key={edition.id}
                    label={edition.label}
                    selected={layout === edition.id}
                    onPress={() => selectLayout(edition.id)}
                  />
                ))}
              </Section>

              <Section title="Font">
                {fontOptions.length > 0 ? (
                  fontOptions.map((option) => (
                    <Row
                      key={option.id}
                      label={option.label}
                      detail={
                        option.id === defaultFontVariant(layout)
                          ? "Layout default"
                          : undefined
                      }
                      selected={selectedVariant === option.id}
                      onPress={() => setFontVariant(option.id)}
                    />
                  ))
                ) : (
                  <Text style={{ fontSize: 13, color: MUTED, paddingVertical: 10 }}>
                    This layout draws its printed page face.
                  </Text>
                )}
              </Section>

              <Section title="Ornaments">
                <Row
                  label="Match the edition"
                  selected={ornament === "auto"}
                  onPress={() => setOrnament("auto")}
                />
                <Row
                  label="None"
                  selected={ornament === "none"}
                  onPress={() => setOrnament("none")}
                />
              </Section>

              <Section title="Theme">
                <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
                  <ThemeChip
                    label="Light"
                    active={theme === "light"}
                    onPress={() => setTheme("light")}
                  />
                  <ThemeChip
                    label="Dark"
                    active={theme === "dark"}
                    onPress={() => setTheme("dark")}
                  />
                </View>
              </Section>

              <Section title="Page">
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginTop: 6,
                  }}
                >
                  <PageButton
                    label="Previous page"
                    glyph="‹"
                    disabled={page <= 1}
                    onPress={() => step(-1)}
                  />
                  <TextInput
                    value={pageDraft}
                    onChangeText={setPageDraft}
                    onSubmitEditing={commitPage}
                    onBlur={commitPage}
                    keyboardType="number-pad"
                    returnKeyType="go"
                    maxLength={3}
                    accessibilityLabel="Page number"
                    style={{
                      width: 68,
                      height: 38,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#d6d3d1",
                      backgroundColor: "#fff",
                      textAlign: "center",
                      fontSize: 14,
                      color: INK,
                    }}
                  />
                  <Text style={{ fontSize: 12, color: MUTED }}>
                    of {LAST_PAGE}
                  </Text>
                  <PageButton
                    label="Next page"
                    glyph="›"
                    disabled={page >= LAST_PAGE}
                    onPress={() => step(1)}
                  />
                </View>
              </Section>
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              onPress={() => setSettingsOpen(false)}
              style={({ pressed }) => ({
                marginTop: 6,
                height: 44,
                borderRadius: 10,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: INK,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text style={{ fontSize: 14, fontWeight: "600", color: "#fafaf9" }}>
                Done
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
