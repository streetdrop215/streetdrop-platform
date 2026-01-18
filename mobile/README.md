# StreetDrop Mobile App

React Native mobile app for StreetDrop delivery platform, built with Expo.

## Features

- **Multi-role Support**: Customer, Driver, and Merchant experiences
- **Real-time GPS Tracking**: Live location updates for deliveries
- **Authentication**: Secure JWT-based login/registration
- **Delivery Management**: Create, track, and manage deliveries
- **Earnings Dashboard**: Driver earnings and statistics
- **Push Notifications**: Delivery status updates (requires setup)

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Expo Go app on your mobile device

### Installation

```bash
cd mobile
npm install
```

### Configure API URL

Edit `src/services/api.js` and set your API URL:

```javascript
const API_BASE_URL = 'https://your-replit-url.repl.co';
```

Or set the environment variable:
```bash
EXPO_PUBLIC_API_URL=https://your-replit-url.repl.co
```

### Run Development

```bash
npx expo start
```

Scan the QR code with Expo Go app on your phone.

## Project Structure

```
mobile/
  App.js                    # Main app entry
  app.json                  # Expo configuration
  src/
    contexts/
      AuthContext.js        # Authentication state management
    navigation/
      RootNavigator.js      # Role-based navigation switching
      AuthNavigator.js      # Login/Register flow
      CustomerNavigator.js  # Customer tab navigation
      DriverNavigator.js    # Driver tab navigation
      MerchantNavigator.js  # Merchant tab navigation
    screens/
      auth/
        WelcomeScreen.js    # Welcome/landing screen
        LoginScreen.js      # Sign in screen
        RegisterScreen.js   # Create account screen
      customer/
        HomeScreen.js       # Tracking search, recent deliveries
        TrackDeliveryScreen.js  # Delivery tracking with timeline
        OrderHistoryScreen.js   # Past orders list
        ProfileScreen.js    # User profile and settings
      driver/
        HomeScreen.js       # Available jobs list
        ActiveDeliveryScreen.js # Active delivery with GPS
        EarningsScreen.js   # Earnings dashboard
        ProfileScreen.js    # Driver profile
      merchant/
        HomeScreen.js       # Dashboard with stats
        CreateDeliveryScreen.js # New delivery form
        OrdersScreen.js     # Order management
        ProfileScreen.js    # Business profile
    services/
      api.js                # API client with auth
```

## Building for Production

### iOS (App Store)

1. Create Expo account: https://expo.dev
2. Install EAS CLI: `npm install -g eas-cli`
3. Login: `eas login`
4. Configure build: `eas build:configure`
5. Build for iOS: `eas build --platform ios`
6. Submit to App Store: `eas submit --platform ios`

### Android (Google Play)

1. Build for Android: `eas build --platform android`
2. Submit to Play Store: `eas submit --platform android`

## App Store Requirements

Before publishing, ensure you have:

- [ ] Privacy Policy URL
- [ ] App icons (1024x1024 for App Store)
- [ ] Screenshots for different device sizes
- [ ] App description and keywords
- [ ] Age rating questionnaire completed
- [ ] Apple Developer account ($99/year) for iOS
- [ ] Google Play Console account ($25 one-time) for Android

## Environment Variables

| Variable | Description |
|----------|-------------|
| EXPO_PUBLIC_API_URL | Backend API URL |

## Tech Stack

- React Native with Expo
- React Navigation (bottom tabs, stack)
- Expo Location (GPS tracking)
- Expo Secure Store (token storage)
- React Native Maps (map views)
