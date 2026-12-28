// The app's name and URL scheme, which app.config.js takes from app-identity.json.
import Constants from 'expo-constants';

const config = Constants.expoConfig;

export const appName = config?.name ?? '';

/** Undefined when there isn't exactly one scheme. */
export const appScheme = typeof config?.scheme === 'string' ? config.scheme : undefined;
