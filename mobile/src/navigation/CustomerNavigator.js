import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import CustomerHomeScreen from '../screens/customer/HomeScreen';
import TrackDeliveryScreen from '../screens/customer/TrackDeliveryScreen';
import OrderHistoryScreen from '../screens/customer/OrderHistoryScreen';
import ProfileScreen from '../screens/customer/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ name, focused }) {
  const icons = {
    Home: focused ? '🏠' : '🏡',
    Track: focused ? '📍' : '📌',
    History: focused ? '📋' : '📄',
    Profile: focused ? '👤' : '👥',
  };
  return <Text style={{ fontSize: 24 }}>{icons[name]}</Text>;
}

function HomeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="CustomerHome"
        component={CustomerHomeScreen}
        options={{ title: 'StreetDrop' }}
      />
      <Stack.Screen
        name="TrackDelivery"
        component={TrackDeliveryScreen}
        options={{ title: 'Track Delivery' }}
      />
    </Stack.Navigator>
  );
}

export default function CustomerNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: 'gray',
        headerStyle: { backgroundColor: '#6366f1' },
        headerTintColor: '#fff',
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Track"
        component={TrackDeliveryScreen}
        options={{ title: 'Track' }}
      />
      <Tab.Screen
        name="History"
        component={OrderHistoryScreen}
        options={{ title: 'Orders' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
