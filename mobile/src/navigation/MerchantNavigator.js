import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';

import MerchantHomeScreen from '../screens/merchant/HomeScreen';
import CreateDeliveryScreen from '../screens/merchant/CreateDeliveryScreen';
import OrdersScreen from '../screens/merchant/OrdersScreen';
import ProfileScreen from '../screens/merchant/ProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ name, focused }) {
  const icons = {
    Dashboard: focused ? '📊' : '📈',
    Create: focused ? '➕' : '✚',
    Orders: focused ? '📋' : '📄',
    Profile: focused ? '👤' : '👥',
  };
  return <Text style={{ fontSize: 24 }}>{icons[name]}</Text>;
}

function DashboardStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="MerchantHome"
        component={MerchantHomeScreen}
        options={{ title: 'Dashboard' }}
      />
    </Stack.Navigator>
  );
}

export default function MerchantNavigator() {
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
        name="Dashboard"
        component={DashboardStack}
        options={{ headerShown: false }}
      />
      <Tab.Screen
        name="Create"
        component={CreateDeliveryScreen}
        options={{ title: 'New Delivery' }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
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
