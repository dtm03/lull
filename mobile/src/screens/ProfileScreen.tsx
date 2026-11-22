import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { profileApi } from '../api/endpoints';
import type { VisitedCity } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { LeafletMap, MapMarker } from '../components/LeafletMap';
import { Button, Card, ErrorNotice, Loading, Screen } from '../components/ui';
import { colors, radius, spacing, typography } from '../theme';
import { countryFlag, formatDateOnly, formatMoney } from '../utils/format';

export function ProfileScreen() {
  const { user, signOut, biometricAvailable, biometricEnabled, setBiometricEnabled } = useAuth();
  const stats = useQuery({ queryKey: ['profile', 'stats'], queryFn: profileApi.stats });

  const markers = useMemo<MapMarker[]>(
    () =>
      (stats.data?.cities ?? [])
        .filter(hasCoordinates)
        .map((city) => ({
          id: `${city.city}-${city.countryCode}`,
          latitude: city.latitude!,
          longitude: city.longitude!,
          title: city.city,
          subtitle: `${city.countryName ?? ''} \u00b7 ${city.visits} ${
            city.visits === 1 ? 'booking' : 'bookings'
          }`,
          glyph: '\u2022',
          color: colors.accent,
        })),
    [stats.data],
  );

  const spend = Object.entries(stats.data?.spendByCurrency ?? {});

  return (
    <Screen style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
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

        {stats.data && (
          <>
            <View style={styles.statRow}>
              <Stat value={stats.data.countryCount} label="Countries" />
              <Stat value={stats.data.cityCount} label="Cities" />
              <Stat value={stats.data.tripCount} label="Trips" />
              <Stat value={stats.data.bookingCount} label="Bookings" />
            </View>

            <Text style={typography.heading}>Where you have been</Text>
            {markers.length > 0 ? (
              <LeafletMap markers={markers} style={styles.map} maxZoom={4} />
            ) : (
              <Card>
                <Text style={typography.caption}>
                  Your map fills in as you add bookings with a location to your trips.
                </Text>
              </Card>
            )}

            {spend.length > 0 && (
              <>
                <Text style={typography.heading}>What it cost</Text>
                <Card style={styles.spendCard}>
                  {spend.map(([currency, amount]) => (
                    <View key={currency} style={styles.spendRow}>
                      <Text style={typography.body}>{currency}</Text>
                      <Text style={styles.spendAmount}>{formatMoney(amount, currency)}</Text>
                    </View>
                  ))}
                  <Text style={typography.caption}>
                    Totalled from the prices on your bookings, kept separate per currency so
                    nothing is converted behind your back.
                  </Text>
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

function hasCoordinates(city: VisitedCity): boolean {
  return city.latitude !== undefined && city.longitude !== undefined;
}

function initials(name?: string): string {
  if (!name) {
    return '\u{1F9F3}';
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
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.textInverse, fontSize: 22, fontWeight: '700' },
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
  statValue: { fontSize: 24, fontWeight: '700', color: colors.primaryDark },
  map: { height: 260 },
  spendCard: { gap: spacing.sm },
  spendRow: { flexDirection: 'row', justifyContent: 'space-between' },
  spendAmount: { fontSize: 15, fontWeight: '700', color: colors.text },
  countryList: { gap: spacing.md },
  countryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flag: { fontSize: 26 },
  countryText: { flex: 1, gap: 2 },
  sectionSpacing: { marginTop: spacing.lg },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  settingText: { flex: 1, gap: 2 },
});
