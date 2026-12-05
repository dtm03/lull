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
  contentStyle: { backgroundColor: 'transparent' },
} as const;

const hiddenHeader = {
  headerShown: false,
  headerBackVisible: false,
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
        options={{ headerShown: false }}
      />
      <TripsStack.Screen
        name="CreateTrip"
        component={CreateTripScreen}
        options={hiddenHeader}
      />
      <TripsStack.Screen
        name="ImportTicket"
        component={ImportTicketScreen}
        options={hiddenHeader}
      />
      <TripsStack.Screen
        name="AddBooking"
        component={AddBookingScreen}
        options={hiddenHeader}
      />
      <TripsStack.Screen
        name="EditBooking"
        component={EditBookingScreen}
        options={hiddenHeader}
      />
      <TripsStack.Screen
        name="ShareTrip"
        component={ShareTripScreen}
        options={hiddenHeader}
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
        options={{ headerShown: false }}
      />
      <DiscoverStack.Screen
        name="ImportTicket"
        component={ImportTicketScreen}
        options={hiddenHeader}
      />
      <DiscoverStack.Screen
        name="AddBooking"
        component={AddBookingScreen}
        options={hiddenHeader}
      />
      <DiscoverStack.Screen
        name="EditBooking"
        component={EditBookingScreen}
        options={hiddenHeader}
      />
      <DiscoverStack.Screen
        name="ShareTrip"
        component={ShareTripScreen}
        options={hiddenHeader}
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
        tabBarInactiveTintColor: colors.ink,
        tabBarStyle: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          paddingTop: 2,
        },
        tabBarBackground: () => null,
        sceneStyle: { backgroundColor: 'transparent' },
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

