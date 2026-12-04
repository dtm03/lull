import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useAuth } from '../auth/AuthContext';
import { SignInScreen } from '../auth/SignInScreen';
import { UnlockScreen } from '../auth/UnlockScreen';
import { Loading, Screen } from '../components/ui';
import { AddBookingScreen, EditBookingScreen } from '../screens/AddBookingScreen';
import { CreateTripScreen } from '../screens/CreateTripScreen';
import { DiscoverScreen } from '../screens/DiscoverScreen';
import { ImportTicketScreen } from '../screens/ImportTicketScreen';
import { MyTripsScreen } from '../screens/MyTripsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ShareTripScreen } from '../screens/ShareTripScreen';
import { TripDetailScreen } from '../screens/TripDetailScreen';
import { tabIconNames } from '../theme/icons';
import { colors } from '../theme';
import type { DiscoverStackParams, TabParams, TripsStackParams } from './types';

const TripsStack = createNativeStackNavigator<TripsStackParams>();
const DiscoverStack = createNativeStackNavigator<DiscoverStackParams>();
const Tabs = createBottomTabNavigator<TabParams>();

const headerStyle = {
  headerStyle: { backgroundColor: colors.paper },
  headerShadowVisible: false,
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: 'Manrope_600SemiBold' },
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
        options={{ title: 'Add activity' }}
      />
      <TripsStack.Screen
        name="EditBooking"
        component={EditBookingScreen}
        options={{ title: 'Edit activity' }}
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
      <DiscoverStack.Screen
        name="ImportTicket"
        component={ImportTicketScreen}
        options={{ title: 'Import' }}
      />
      <DiscoverStack.Screen
        name="AddBooking"
        component={AddBookingScreen}
        options={{ title: 'Add activity' }}
      />
      <DiscoverStack.Screen
        name="EditBooking"
        component={EditBookingScreen}
        options={{ title: 'Edit activity' }}
      />
      <DiscoverStack.Screen
        name="ShareTrip"
        component={ShareTripScreen}
        options={{ title: 'Share this trip' }}
      />
    </DiscoverStack.Navigator>
  );
}

function tabIcon(name: keyof typeof tabIconNames) {
  return function TabIcon({ color }: { color: string }) {
    return <Ionicons name={tabIconNames[name]} size={22} color={color} />;
  };
}

function AppTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.sun,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: 4,
        },
        tabBarLabelStyle: { fontFamily: 'Manrope_600SemiBold', fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="TripsTab"
        component={TripsNavigator}
        options={{ title: 'My trips', tabBarIcon: tabIcon('trips') }}
      />
      <Tabs.Screen
        name="DiscoverTab"
        component={DiscoverNavigator}
        options={{ title: 'Discover', tabBarIcon: tabIcon('discover') }}
      />
      <Tabs.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'Profile', tabBarIcon: tabIcon('profile') }}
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

