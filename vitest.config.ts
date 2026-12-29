import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    // `scripts/` tests cover the build-time parsers, which are not shipped.
    include: [
      'src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
      // The RN playground keeps its pure reader helpers here so they run in
      // the same suite without pulling React Native into vitest.
      'playground/rn-expo/src/**/*.test.ts',
    ],
    setupFiles: ['src/test/setup.ts'],
    alias: {
      // Stub the real `react-native` package — its index.js re-exports
      // Flow type definitions that vite can't transform. The stub at
      // src/test/react-native-stub.ts provides just enough surface for
      // component tests under @testing-library/react.
      'react-native': resolve(__dirname, 'src/test/react-native-stub.ts'),
      'expo-asset': resolve(__dirname, 'src/test/expo-asset-stub.ts'),
      'expo-file-system': resolve(__dirname, 'src/test/expo-file-system-stub.ts'),
    },
  },
});
