import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { BottomSheet, RNHostView } from "@expo/ui";
import { CaretRight, Compass, Info } from "phosphor-react-native";

type Props = {
  open: boolean;
  theme: "light" | "dark";
  aboutLabel: string;
  navigateLabel: string;
  onClose: () => void;
  onAbout: () => void;
  onNavigate: () => void;
};

export function MoreSheet({
  open,
  theme,
  aboutLabel,
  navigateLabel,
  onClose,
  onAbout,
  onNavigate,
}: Props) {
  const dark = theme === "dark";
  const ink = dark ? "#f5f5f5" : "#1c1917";
  const muted = dark ? "#a1a1aa" : "#78716c";
  const surface = dark ? "#1a1a2e" : "#fafaf9";
  const border = dark ? "#2a2a45" : "#e7e5e4";

  const row = (
    label: string,
    icon: ReactNode,
    onPress: () => void,
  ) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {icon}
      <Text style={{ flex: 1, fontSize: 15, color: ink }}>{label}</Text>
      <CaretRight size={16} color={muted} />
    </Pressable>
  );

  return (
    <BottomSheet
      isPresented={open}
      onDismiss={onClose}
      contentPadding={0}
      containerColor={surface}
    >
      <RNHostView style={{ backgroundColor: surface }}>
        <View style={{ paddingHorizontal: 20, paddingVertical: 6 }}>
          {row(aboutLabel, <Info size={20} color={muted} />, onAbout)}
          {row(
            navigateLabel,
            <Compass size={20} color={muted} />,
            onNavigate,
          )}
        </View>
      </RNHostView>
    </BottomSheet>
  );
}
