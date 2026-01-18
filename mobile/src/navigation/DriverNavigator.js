import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import DriverHomeScreen from '../screens/driver/HomeScreen';
import ActiveDeliveryScreen from '../screens/driver/ActiveDeliveryScreen';
import EarningsScreen from '../screens/driver/EarningsScreen';
import ProfileScreen from '../screens/driver/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ name, focused }) {
  const icons = {
    Jobs: focused ? '📦' : '📤',
    Active: focused ? '🚗' : '🚙',
    Earnings: focused ? '💰' : '💵',
    Profile: focused ? '👤' : '👥',
  };
  return <Text style={{ fontSize: 24 }}>{icons[name]}</Text>;
}

function JobsStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="DriverHome"
        component={DriverHomeScreen}
        options={{ title: 'Available Jobs' }}
      />
      <Stack.Screen
        name="ActiveDelivery"
        component={ActiveDeliveryScreen}
        options={{ title: 'Active Delivery' }}
      />
    </Stack.Navigator>
  );
}

export default function DriverNavigator() {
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
        name="Jobs"
        component={JobsStack}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Active"
        component={ActiveDeliveryScreen}
        options={{ title: 'Active' }}
      />
      <Tab.Screen
        name="Earnings"
        component={EarningsScreen}
        options={{ title: 'Earnings' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
