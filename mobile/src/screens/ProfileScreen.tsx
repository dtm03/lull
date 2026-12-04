import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { profileApi } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { BrandMark } from '../components/BrandMark';
import { WorldVisitMap } from '../components/WorldVisitMap';
import { Button, Card, ErrorNotice, Loading, Screen } from '../components/ui';
import { colors, fontFamily, radius, spacing, typography } from '../theme';
import { countryFlag, formatDateOnly } from '../utils/format';

export function ProfileScreen() {
  const { user, signOut, biometricAvailable, biometricEnabled, setBiometricEnabled } = useAuth();
  const stats = useQuery({ queryKey: ['profile', 'stats'], queryFn: profileApi.stats });

  const visitedCodes = useMemo(
    () => (stats.data?.countries ?? []).map((c) => c.code),
    [stats.data],
  );

  return (
    <Screen style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <BrandMark size="sm" style={styles.brand} />
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user?.displayName)}</Text>
          </View>
          <View style={styles.identityText}>
            <Text style={typography.heading}>{user?.displayName ?? 'Traveller'}</Text>
            <Text style={typography.caption}>{user?.email}</Text>
            {!!user?.homeCountryCode && (
              <Text style={typography.caption}>
                Home {countryFlag(user.homeCountryCode)} {user.homeCountryCode}
              </Text>
            )}
          </View>
        </View>

        {stats.isLoading && <Loading label="Counting your travels" />}
        {stats.isError && (
          <ErrorNotice message={(stats.error as Error).message} onRetry={() => stats.refetch()} />
        )}

        <Text style={typography.heading}>Where you have been</Text>
        <WorldVisitMap visitedCountryCodes={visitedCodes} style={styles.map} />
        <Text style={typography.caption}>
          {visitedCodes.length === 0
            ? 'Countries you visit will be shaded here as you add trips.'
            : `${visitedCodes.length} ${visitedCodes.length === 1 ? 'country' : 'countries'} visited`}
        </Text>

        {stats.data && (
          <>
            <View style={styles.statRow}>
              <Stat value={stats.data.countryCount} label="Countries" />
              <Stat value={stats.data.cityCount} label="Cities" />
              <Stat value={stats.data.tripCount} label="Trips" />
            </View>

            {stats.data.cities.length > 0 && (
              <>
                <Text style={typography.heading}>Cities</Text>
                <Card style={styles.cityList}>
                  {stats.data.cities.map((entry) => (
                    <View
                      key={`${entry.countryCode ?? 'xx'}-${entry.city}`}
                      style={styles.cityRow}
                    >
                      <Text style={styles.flag}>
                        {entry.countryCode ? countryFlag(entry.countryCode) : '\u{1F4CD}'}
                      </Text>
                      <View style={styles.countryText}>
                        <Text style={typography.body}>{entry.city}</Text>
                        <Text style={typography.caption}>
                          {entry.countryName ?? entry.countryCode ?? 'Unknown country'}
                          {entry.visits > 1 ? ` \u00b7 ${entry.visits} visits` : ''}
                          {entry.firstVisit
                            ? ` \u00b7 first ${formatDateOnly(entry.firstVisit)}`
                            : ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </Card>
              </>
            )}

            {stats.data.countries.length > 0 && (
              <>
                <Text style={typography.heading}>Countries</Text>
                <Card style={styles.countryList}>
                  {stats.data.countries.map((country) => (
                    <View key={country.code} style={styles.countryRow}>
                      <Text style={styles.flag}>{countryFlag(country.code)}</Text>
                      <View style={styles.countryText}>
                        <Text style={typography.body}>{country.name}</Text>
                        <Text style={typography.caption}>
                          {country.cityCount} {country.cityCount === 1 ? 'city' : 'cities'}
                          {country.firstVisit
                            ? ` \u00b7 first visit ${formatDateOnly(country.firstVisit)}`
                            : ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </Card>
              </>
            )}
          </>
        )}

        <Text style={[typography.heading, styles.sectionSpacing]}>Settings</Text>
        <Card>
          <View style={styles.settingRow}>
            <View style={styles.settingText}>
              <Text style={typography.subheading}>Unlock with Face ID</Text>
              <Text style={typography.caption}>
                {biometricAvailable
                  ? 'Ask for your face or fingerprint when reopening the app.'
                  : 'This device has no biometrics set up.'}
              </Text>
            </View>
            <Switch
              value={biometricEnabled}
              disabled={!biometricAvailable}
              onValueChange={setBiometricEnabled}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        </Card>

        <Button title="Sign out" variant="danger" onPress={signOut} />
      </ScrollView>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={typography.caption}>{label}</Text>
    </View>
  );
}

function initials(name?: string): string {
  if (!name) {
    return '?';
  }
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  brand: { marginBottom: spacing.xs },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.peach,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarText: {
    color: colors.ink,
    fontSize: 22,
    fontFamily: fontFamily.semibold,
  },
  identityText: { flex: 1, gap: 2 },
  statRow: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.text },
  map: { height: 220 },
  cityList: { gap: spacing.md },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  countryList: { gap: spacing.md },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flag: { fontSize: 26 },
  countryText: { flex: 1, gap: 2 },
  sectionSpacing: { marginTop: spacing.lg },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  settingText: { flex: 1, gap: 2 },
});