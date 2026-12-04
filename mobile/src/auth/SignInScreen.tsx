import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '../api/client';
import { BrandMark } from '../components/BrandMark';
import { LullOrb } from '../components/LullOrb';
import { Button, Field, Screen } from '../components/ui';
import { DEMO_MODE } from '../config';
import { colors, fontFamily, spacing, typography } from '../theme';
import { useAuth } from './AuthContext';

export function SignInScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [homeCountry, setHomeCountry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const isSignUp = mode === 'signUp';

  async function submit() {
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      if (isSignUp) {
        await signUp({
          email,
          password,
          displayName: displayName.trim(),
          homeCountryCode: homeCountry.trim() ? homeCountry.trim().toUpperCase() : undefined,
        });
      } else {
        await signIn(email, password);
      }
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        setFieldErrors(caught.fieldErrors ?? {});
      } else {
        setError('Could not reach the server. Is the backend running?');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen scroll>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <View style={styles.heroOrb}>
            <LullOrb size={72} glow />
          </View>
          <BrandMark size="lg" />
          <Text style={styles.tagline}>A calm trip planner</Text>
          <Text style={typography.caption}>
            Every flight, stay and meal from every trip — gathered without the rush.
          </Text>
          {DEMO_MODE && (
            <Text style={styles.demoHint}>
              Demo mode: any email and password work; nothing leaves this device.
            </Text>
          )}
        </View>

        <View style={styles.form}>
          {isSignUp && (
            <Field
              label="Your name"
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Alex Traveller"
              autoCapitalize="words"
              error={fieldErrors.displayName}
            />
          )}

          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            error={fieldErrors.email}
          />

          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
            secureTextEntry
            error={fieldErrors.password}
          />

          {isSignUp && (
            <Field
              label="Home country"
              value={homeCountry}
              onChangeText={setHomeCountry}
              placeholder="DE"
              autoCapitalize="characters"
              maxLength={2}
              hint="Two-letter code, used to work out which countries are new to you."
              error={fieldErrors.homeCountryCode}
            />
          )}

          {!!error && <Text style={styles.error}>{error}</Text>}

          <Button
            title={isSignUp ? 'Create account' : 'Sign in'}
            onPress={submit}
            loading={busy}
          />
          <Button
            title={isSignUp ? 'I already have an account' : 'Create a new account'}
            variant="ghost"
            onPress={() => {
              setMode(isSignUp ? 'signIn' : 'signUp');
              setError(null);
              setFieldErrors({});
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  heroOrb: { marginBottom: spacing.sm },
  tagline: {
    fontSize: 15,
    fontFamily: fontFamily.medium,
    color: colors.textMuted,
    marginTop: -4,
  },
  form: { gap: spacing.md },
  error: { color: colors.danger, fontSize: 14 },
  demoHint: {
    ...typography.caption,
    color: colors.warning,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
