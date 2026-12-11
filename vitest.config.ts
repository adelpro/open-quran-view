import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    // `scripts/` tests cover the build-time parsers, which are not shipped.
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
    alias: {
      // Stub the real `react-native` package — its index.js re-exports
      // Flow type definitions that vite can't transform. The stub at
      // src/test/react-native-stub.ts provides just enough surface for
      // component tests under @testing-library/react.
      'react-native': resolve(__dirname, 'src/test/react-native-stub.ts'),
    },
  },
});
