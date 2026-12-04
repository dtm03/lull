import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LullOrb } from '../components/LullOrb';
import { Button, Screen } from '../components/ui';
import { spacing, typography } from '../theme';
import { useAuth } from './AuthContext';

/** Shown when a valid session is stored but still needs Face ID / fingerprint to open. */
export function UnlockScreen() {
  const { unlock, signOut, user } = useAuth();
  const [failed, setFailed] = useState(false);

  const attempt = useCallback(async () => {
    setFailed(false);
    const ok = await unlock();
    if (!ok) {
      setFailed(true);
    }
  }, [unlock]);

  useEffect(() => {
    attempt();
  }, [attempt]);

  return (
    <Screen>
      <View style={styles.container}>
        <LullOrb size={56} glow />
        <Text style={typography.heading}>Welcome back{user ? `, ${user.displayName}` : ''}</Text>
        <Text style={[typography.caption, styles.center]}>
          {failed
            ? 'That did not work. Try again, or sign out to use your password.'
            : 'Unlock with Face ID or your fingerprint to see your trips.'}
        </Text>
        <Button title="Unlock" onPress={attempt} style={styles.action} />
        <Button title="Sign out instead" variant="ghost" onPress={signOut} style={styles.action} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  icon: { fontSize: 56, marginBottom: spacing.md },
  center: { textAlign: 'center', paddingHorizontal: spacing.xl },
  action: { alignSelf: 'stretch', marginTop: spacing.sm },
});
