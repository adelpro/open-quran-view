import { OpenQuranViewRN } from "open-quran-view/view/rn";
import { View } from "react-native";

/**
 * Playground entry for the React Native view.
 *
 * `hafs-tanzil-unicode` pairs the Tanzil Uthmani text with cpfair's ahkam on
 * the King Fahd printed grid, drawn by the KFGQPC Hafs face (one file, no
 * page downloads). `hafs-madani-unicode` shows the printed page characters
 * with no colouring; the two Warsh ids mirror them in the Warsh verse space.
 *
 * See docs/guides/mushaf-comparison.md for the full font strategy.
 */
export default function Home() {
  return (
    <View style={{ flex: 1 }}>
      <OpenQuranViewRN page={1} theme="light" mushafLayout="hafs-tanzil-unicode" />
    </View>
  );
}