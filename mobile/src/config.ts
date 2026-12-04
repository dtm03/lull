import Constants from 'expo-constants';

const BACKEND_PORT = 8080;

/**
 * When true, all API modules serve in-memory demo data. No Docker, database, or Spring Boot
 * required — run `npm run start:demo` (or set EXPO_PUBLIC_DEMO_MODE=true in `mobile/.env`).
 */
export const DEMO_MODE =
  process.env.EXPO_PUBLIC_DEMO_MODE === 'true' ||
  process.env.EXPO_PUBLIC_DEMO_MODE === '1';

/**
 * Works out where the Spring backend is.
 *
 * On a physical phone `localhost` would point at the phone itself, so we reuse the host that
 * Expo is already serving the bundle from -- that is this computer's address on the network.
 * Set EXPO_PUBLIC_API_URL in `mobile/.env` to override, e.g. when the backend runs elsewhere.
 */
function resolveApiBaseUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_URL;
  if (override) {
    return override.replace(/\/$/, '');
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig
      ?.debuggerHost;

  const host = hostUri?.split(':')[0];
  return host ? `http://${host}:${BACKEND_PORT}` : `http://localhost:${BACKEND_PORT}`;
}

export const API_BASE_URL = resolveApiBaseUrl();
