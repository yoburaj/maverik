module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [
    [
      "module-resolver",
      {
        root: ["./src"],
        alias: {
          "@": "./src",
          "@assets": "./src/assets",
        },
      },
    ],
    "react-native-reanimated/plugin",
  ],
};