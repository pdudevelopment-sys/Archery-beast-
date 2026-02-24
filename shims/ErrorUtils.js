const ErrorUtils = global.ErrorUtils || {
  setGlobalHandler: () => {},
  getGlobalHandler: () => () => {},
  reportError: () => {},
  reportFatalError: () => {},
};

export default ErrorUtils;
