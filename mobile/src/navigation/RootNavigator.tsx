import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { SignInScreen } from '../auth/SignInScreen';
import { UnlockScreen } from '../auth/UnlockScreen';
import { Loading, Screen } from '../components/ui';
import { AddBookingScreen } from '../screens/AddBookingScreen';
import { CreateTripScreen } from '../screens/CreateTripScreen';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { ImportTicketScreen } from '../screens/ImportTicketScreen';
import { MyTripsScreen } from '../screens/MyTripsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ShareTripScreen } from '../screens/ShareTripScreen';
import { TripDetailScreen } from '../screens/TripDetailScreen';
import { colors } from '../theme';
import type { DiscoverStackParams, TabParams, TripsStackParams } from './types';

const TripsStack = createNativeStackNavigator<TripsStackParams>();
const DiscoverStack = createNativeStackNavigator<DiscoverStackParams>();
const Tabs = createBottomTabNavigator<TabParams>();

const headerStyle = {
  headerStyle: { backgroundColor: colors.background },
  headerShadowVisible: false,
  headerTintColor: colors.text,
} as const;

function TripsNavigator() {
  return (
    <TripsStack.Navigator screenOptions={headerStyle}>
      <TripsStack.Screen
        name="MyTrips"
        component={MyTripsScreen}
        options={{ headerShown: false }}
      />
      <TripsStack.Screen
        name="TripDetail"
        component={TripDetailScreen}
        options={{ title: '', headerBackTitle: 'Trips' }}
      />
      <TripsStack.Screen
        name="CreateTrip"
        component={CreateTripScreen}
        options={{ title: 'New trip' }}
      />
      <TripsStack.Screen
        name="ImportTicket"
        component={ImportTicketScreen}
        options={{ title: 'Import' }}
      />
      <TripsStack.Screen
        name="AddBooking"
        component={AddBookingScreen}
        options={{ title: 'Add a booking' }}
      />
      <TripsStack.Screen
        name="ShareTrip"
        component={ShareTripScreen}
        options={{ title: 'Share this trip' }}
      />
    </TripsStack.Navigator>
  );
}

function DiscoverNavigator() {
  return (
    <DiscoverStack.Navigator screenOptions={headerStyle}>
      <DiscoverStack.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ headerShown: false }}
      />
      <DiscoverStack.Screen
        name="TripDetail"
        component={TripDetailScreen}
        options={{ title: '', headerBackTitle: 'Discover' }}
      />
    </DiscoverStack.Navigator>
  );
}

/** Emoji keep the tab bar dependency-free and identical on both platforms. */
function tabIcon(glyph: string) {
  return function TabIcon({ color }: { color: string }) {
    return <Text style={[styles.tabIcon, { color }]}>{glyph}</Text>;
  };
}

function AppTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="TripsTab"
        component={TripsNavigator}
        options={{ title: 'My trips', tabBarIcon: tabIcon('\u{1F9F3}') }}
      />
      <Tabs.Screen
        name="DiscoverTab"
        component={DiscoverNavigator}
        options={{ title: 'Discover', tabBarIcon: tabIcon('\u{1F9ED}') }}
      />
      <Tabs.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'Profile', tabBarIcon: tabIcon('\u{1F464}') }}
      />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <Screen>
        <Loading label="Getting your trips ready" />
      </Screen>
    );
  }
  if (status === 'signedOut') {
    return <SignInScreen />;
  }
  if (status === 'locked') {
    return <UnlockScreen />;
  }
  return (
    <NavigationContainer>
      <AppTabs />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabIcon: { fontSize: 20 },
});
