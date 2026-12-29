export const Asset = {
  fromModule: (mod: unknown) => ({
    localUri: String(mod),
    uri: String(mod),
    downloadAsync: async () => undefined,
  }),
};
