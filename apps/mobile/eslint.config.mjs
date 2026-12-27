// The shared base plus Expo's rules (https://docs.expo.dev/guides/using-eslint/).
import { defineConfig } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';
import base from '../../eslint.config.base.mjs';

export default defineConfig(expoConfig, ...base, { ignores: ['dist/**', 'android/**', 'ios/**', '.expo/**'] });
