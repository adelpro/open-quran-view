// Stub for `react-native` used by vitest. The real package's index.js
// re-exports Flow type definitions (./index.js.flow) which vite can't
// transform. This shim provides just enough surface for the RN view
// components in src/view/rn/ to render under @testing-library/react.

import React from "react";

type AnyProps = { children?: React.ReactNode } & Record<string, unknown>;

const passthrough = (name: string) => {
  const Cmp = ({ children, ...rest }: AnyProps) =>
    React.createElement(name, rest, children);
  Cmp.displayName = name;
  return Cmp;
};

const flattenStyle = (style: unknown): React.CSSProperties | undefined => {
  if (Array.isArray(style)) {
    return Object.assign({}, ...style.map(flattenStyle));
  }
  return style as React.CSSProperties | undefined;
};

export const View = passthrough("View");

// Text accepts onPress because the RN line renders words as nested pressable
// Text runs. RN-only props are stripped so the DOM span stays valid.
export const Text = ({
  children,
  onPress,
  onLongPress,
  onLayout: _onLayout,
  style,
  allowFontScaling: _allowFontScaling,
  numberOfLines: _numberOfLines,
  suppressHighlighting: _suppressHighlighting,
  ...rest
}: AnyProps & {
  onPress?: () => void;
  onLongPress?: () => void;
  onLayout?: (event: unknown) => void;
  style?: unknown;
}) =>
  React.createElement(
    "span",
    {
      onClick: onPress,
      onContextMenu: onLongPress
        ? (e: React.MouseEvent) => {
            e.preventDefault();
            onLongPress();
          }
        : undefined,
      style: flattenStyle(style),
      ...rest,
    },
    children,
  );
Text.displayName = "Text";

export const Image = ({ children, ...rest }: AnyProps) =>
  React.createElement("img", rest, children);

export const ActivityIndicator = passthrough("ActivityIndicator");
export const ScrollView = passthrough("ScrollView");
export const StyleSheet = {
  create: <T extends object>(s: T): T => s,
  flatten: (s: unknown) => s,
};
export const I18nManager = {
  allowRTL: () => {},
  forceRTL: () => {},
  isRTL: false,
};
export const useWindowDimensions = () => ({ width: 320, height: 640 });

export const Platform = {
  OS: "ios",
  select: <T,>(specifics: { ios?: T; android?: T; default?: T }): T | undefined =>
    specifics.ios ?? specifics.android ?? specifics.default,
};

// Pressable keeps its role so testing-library can still find it.
type PressableProps = AnyProps & { onPress?: () => void };
export const Pressable = ({
  children,
  onPress,
  ...rest
}: PressableProps) =>
  React.createElement(
    "div",
    { role: "button", onClick: onPress, ...rest },
    children,
  );
Pressable.displayName = "Pressable";
