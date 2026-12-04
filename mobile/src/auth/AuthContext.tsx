import * as LocalAuthentication from 'expo-local-authentication';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  forgetTokens,
  onSessionLost,
  persistTokens,
  restoreTokens,
  setTokens,
} from '../api/client';
import { authApi } from '../api/endpoints';
import {
  isBiometricUnlockEnabled,
  setBiometricUnlockEnabled as persistBiometricPreference,
} from '../api/tokenStorage';
import { DEMO_MODE } from '../config';
import { demoSession } from '../api/demo/fixtures';
import { AuthResponse, User } from '../api/types';

/**
 * `locked` means we have valid tokens on the device but the user still has to pass Face ID or
 * their fingerprint. That is the step that stands in for a passkey until the backend is
 * deployed on a real domain.
 */
type Status = 'loading' | 'signedOut' | 'locked' | 'signedIn';

interface AuthState {
  status: Status;
  user: User | null;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: {
    email: string;
    password: string;
    displayName: string;
    homeCountryCode?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  unlock: () => Promise<boolean>;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabledState] = useState(false);

  const applySession = useCallback(async (session: AuthResponse) => {
    await persistTokens({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    });
    setUser(session.user);
    setStatus('signedIn');
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (DEMO_MODE) {
        const session = demoSession();
        await persistTokens({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
        });
        if (!cancelled) {
          setUser(session.user);
          setBiometricAvailable(false);
          setBiometricEnabledState(false);
          setStatus('signedIn');
        }
        return;
      }

      const [hardware, enrolled, preference, stored] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        isBiometricUnlockEnabled(),
        restoreTokens(),
      ]);
      if (cancelled) {
        return;
      }

      const canUseBiometrics = hardware && enrolled;
      setBiometricAvailable(canUseBiometrics);
      setBiometricEnabledState(preference && canUseBiometrics);

      if (!stored) {
        setStatus('signedOut');
        return;
      }

      try {
        const me = await authApi.me();
        if (cancelled) {
          return;
        }
        setUser(me);
        setStatus(preference && canUseBiometrics ? 'locked' : 'signedIn');
      } catch {
        if (!cancelled) {
          await forgetTokens();
          setStatus('signedOut');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    onSessionLost(() => {
      setUser(null);
      setStatus('signedOut');
    });
    return () => onSessionLost(null);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      await applySession(await authApi.login({ email: email.trim(), password }));
    },
    [applySession],
  );

  const signUp = useCallback(
    async (input: {
      email: string;
      password: string;
      displayName: string;
      homeCountryCode?: string;
    }) => {
      await applySession(
        await authApi.register({ ...input, email: input.email.trim() }),
      );
    },
    [applySession],
  );

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Revoking server-side is best effort; the local tokens go either way.
    }
    await forgetTokens();
    setTokens(null);
    setUser(null);
    setStatus('signedOut');
  }, []);

  const unlock = useCallback(async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock your trips',
      fallbackLabel: 'Use passcode',
    });
    if (result.success) {
      setStatus('signedIn');
      return true;
    }
    return false;
  }, []);

  const setBiometricEnabled = useCallback(async (enabled: boolean) => {
    await persistBiometricPreference(enabled);
    setBiometricEnabledState(enabled);
  }, []);

  const refreshUser = useCallback(async () => {
    setUser(await authApi.me());
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      biometricAvailable,
      biometricEnabled,
      signIn,
      signUp,
      signOut,
      unlock,
      setBiometricEnabled,
      refreshUser,
    }),
    [
      status,
      user,
      biometricAvailable,
      biometricEnabled,
      signIn,
      signUp,
      signOut,
      unlock,
      setBiometricEnabled,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
