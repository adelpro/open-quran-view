module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "import",
        {
          libraryName: "phosphor-react-native",
          libraryDirectory: "src/icons",
          camel2DashComponentName: false,
          transformToDefaultImport: false,
        },
      ],
    ],
  };
};
