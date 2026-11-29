global.IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("react-native-safe-area-context", () =>
  jest.requireActual("react-native-safe-area-context/jest/mock").default,
);

jest.mock("expo-status-bar", () => ({
  StatusBar: () => null,
  setStatusBarStyle: jest.fn(),
}));

jest.mock("@blazejkustra/react-native-alert", () => {
  const { Alert } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: {
      alert: (...args: unknown[]) => Alert.alert(...args),
      prompt: (...args: unknown[]) => Alert.prompt(...args),
    },
  };
});
