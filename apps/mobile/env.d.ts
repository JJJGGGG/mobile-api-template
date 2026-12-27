export {};

// Types for the variables of apps/mobile/.env (see .env.example). EXPO_PUBLIC_* values are inlined
// into the app bundle, so never put a secret behind that prefix.
declare global {
  /** Set by Metro: true in development builds, false in release bundles. */
  var __DEV__: boolean;

  namespace NodeJS {
    interface ProcessEnv {
      /** Base URL of the API. */
      EXPO_PUBLIC_API_URL?: string;
    }
  }
}
