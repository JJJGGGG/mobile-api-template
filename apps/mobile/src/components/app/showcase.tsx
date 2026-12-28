import { Redirect } from 'expo-router';

/** The design system on one screen. Only the dev variant has it; any other build goes Home. */
export function Showcase() {
  return <Redirect href="/" />;
}
