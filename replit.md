# StreetDrop Platform

## Overview
StreetDrop is a comprehensive real-time delivery management platform with live GPS tracking, automated dispatch, and portals for admins, merchants, customers, drivers, and droppers (walking/bicycle couriers).

## Project Structure
```
src/
  index.js    - Main Express server with WebSocket support and all API endpoints
  db.js       - PostgreSQL database connection and schema management
  stripeClient.js - Stripe client configuration
  webhookHandlers.js - Stripe webhook handlers
public/
  index.html  - Homepage with stats, live map, and portal links
  admin.html  - Admin dashboard for managing drivers, deliveries, and merchants
  merchant.html - Merchant portal for creating orders and live tracking
  customer.html - Customer portal for live tracking and ratings
  driver.html - Driver portal for GPS tracking and delivery management
  dropper.html - Walking/non-driving dropper portal with GPS and earnings
  track.html  - Public live delivery tracking page
  owner.html  - Owner/creator payment dashboard (admin-protected)
  merchants-signup.html - Merchant signup page with business categories
  appstore.html - App Store for integrations and add-ons
mobile/
  App.js      - React Native/Expo app entry point
  src/
    screens/  - Customer, Driver, Merchant screens
    navigation/ - Role-based navigation
    services/ - API client
    contexts/ - Auth state management
```

## Features
- **Live GPS Tracking**: Real-time driver/dropper location updates via WebSockets
- **JWT Authentication**: Secure login/registration with bcrypt password hashing
- **Admin Dashboard**: Full platform control, manage all users, map filters by service type
- **Merchant Portal**: Create deliveries, track orders, view revenue analytics
- **Customer Portal**: Track deliveries, view history, rate drivers
- **Driver Portal**: Update status, share GPS location, manage deliveries
- **Dropper Portal**: Walking/bicycle delivery management with earnings dashboard
- **Public Tracking**: Anyone can track a delivery with a tracking code
- **Smart Driver Matching**: Find nearest available driver/dropper based on GPS
- **Notifications System**: Real-time delivery update notifications
- **Stripe Integration**: Payment processing with webhooks
- **PostgreSQL Database**: Persistent storage with proper migrations
- **App Store**: Discover and install integrations (payments, analytics, marketing)
- **Mobile App**: React Native/Expo app for iOS and Android (in mobile/ folder)

## Business Categories
- Restaurant & Food
- Retail & E-Commerce
- Grocery & Convenience
- Pharmacy & Health
- Flowers & Gifts
- Alcohol & Beverages
- Pet Supplies
- Ride Share & Transport
- Car Rental
- Medical Cannabis
- Recreational Cannabis
- Other Services

## Vehicle/Transport Types
- Walking
- Bicycle
- Scooter
- Skateboard
- Motorcycle
- Car
- Van
- SUV
- Truck
- Rideshare Vehicle
- Rental Car

## Running the Project
- **Development**: `npm run start`
- The API runs on port 5000

## API Endpoints

### Pages
- `GET /` - Homepage
- `GET /admin` - Admin Dashboard
- `GET /merchant` - Merchant Portal
- `GET /customer` - Customer Portal
- `GET /driver` - Driver Portal
- `GET /dropper` - Dropper Portal
- `GET /track` - Public Tracking Page
- `GET /owner` - Owner Dashboard
- `GET /merchants-signup` - Merchant Signup Page
- `GET /health` - Health check

### Authentication API
- `POST /api/auth/register` - Register new user (customer, merchant, or driver)
- `POST /api/auth/login` - Login with email/password
- `GET /api/auth/me` - Get current user profile (requires JWT)
- `POST /api/auth/admin-login` - Admin login with API key

### Customers API
- `GET /api/customers` - List all customers
- `POST /api/customers` - Create a customer
- `GET /api/customers/:id` - Get customer details
- `GET /api/customers/:id/deliveries` - Get customer's deliveries

### Merchants API
- `GET /api/merchants` - List all merchants
- `POST /api/merchants` - Register a merchant
- `GET /api/merchants/:id` - Get merchant details
- `GET /api/merchants/:id/deliveries` - Get merchant's deliveries
- `GET /api/merchants/:id/stats` - Get merchant analytics

### Drivers API
- `GET /api/drivers` - List all drivers
- `POST /api/drivers` - Create a driver
- `GET /api/drivers/:id` - Get driver details
- `PATCH /api/drivers/:id/status` - Update driver status
- `GET /api/drivers/nearest` - Find nearest available driver by GPS

### Deliveries API
- `GET /api/deliveries` - List all deliveries
- `POST /api/deliveries` - Create a delivery (with auto tracking code)
- `GET /api/deliveries/track/:code` - Track by tracking code
- `PATCH /api/deliveries/:id/status` - Update delivery status
- `PATCH /api/deliveries/:id/assign` - Assign driver to delivery
- `POST /api/deliveries/:id/rate` - Rate a delivery

### Notifications API
- `GET /api/notifications` - Get user's notifications (requires JWT)
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `DELETE /api/notifications/:id` - Delete notification

### Owner API (Admin-Protected)
- `GET /api/owner/stats` - Get platform revenue and statistics
- `GET /api/owner/top-drivers` - Get top drivers by earnings
- `GET /api/owner/recent-deliveries` - Get recent completed deliveries
- `GET /api/owner/merchant-revenue` - Get merchant revenue breakdown

### Other
- `GET /api/locations/latest` - Get latest GPS locations
- `GET /api/stats` - Get platform statistics

## WebSocket Events
- `gps_update` - Driver sends GPS location update
- `driver_location` - Broadcast driver location to all clients
- `new_delivery` - Broadcast new delivery creation
- `delivery_status` - Broadcast delivery status change
- `driver_status` - Broadcast driver status change
- `subscribe_tracking` - Subscribe to specific delivery updates

## Database Tables
- `customers` - Customer profiles with password_hash
- `merchants` - Business/merchant profiles with password_hash
- `drivers` - Driver profiles with ratings, earnings, and password_hash
- `deliveries` - Delivery orders with tracking, pricing, and status
- `gps_locations` - Historical GPS tracking data
- `notifications` - System notifications for users

## Delivery Workflow
1. Merchant creates delivery order (auto-generates tracking code like SD12345678)
2. Admin/system assigns a driver (or driver accepts drop)
3. Driver picks up package (status: picked_up)
4. Driver in transit with live GPS (status: in_transit)
5. Driver completes delivery (status: delivered)
6. Customer rates the delivery

## Pricing
- Base fee: $5.00
- Per km rate: $1.50
- Driver earns 80% of delivery fee
- Platform takes 20% commission

## Authentication
The platform uses JWT-based authentication with bcrypt password hashing:
- Users (customers, merchants, drivers) register and login via the `/api/auth/*` endpoints
- Tokens expire after 7 days
- Tokens stored in localStorage per portal type
- Admin access uses the ADMIN_API_KEY secret via `x-admin-api-key` header or admin JWT token
- Protected routes use `authenticateToken` middleware
- Optional auth uses `optionalAuth` middleware
- Admin-only routes use `adminAuth` middleware

## Security Features
The platform implements comprehensive security hardening:

### Headers & Middleware
- **Helmet**: CSP, HSTS, XSS protection, X-Content-Type-Options, X-Frame-Options
- **Trust Proxy**: Enabled for correct client IP detection behind reverse proxy

### Rate Limiting
- **General API**: 1000 requests per 15 minutes per IP
- **Authentication**: 20 requests per 15 minutes per IP
- **Admin Endpoints**: 10 requests per minute per IP

### Login Throttling
- **Attempt Limit**: 5 failed attempts triggers account lockout
- **Lockout Duration**: 15 minutes
- **Tracking**: In-memory Map with email as key

### Input Validation
- **Email**: RFC-compliant regex validation
- **Password**: Minimum 8 characters
- **Phone**: Optional format validation
- **UUIDs**: Strict UUID v4 format validation
- **Coordinates**: Latitude -90 to 90, Longitude -180 to 180
- **Enums**: Status, vehicle type, business type validation
- **Ratings**: 1-5 range validation
- **Sanitization**: HTML/script tag stripping for all text inputs

### WebSocket Security
- **Authentication Required**: GPS updates require valid driver/dropper JWT
- **Admin Subscriptions**: Require admin authentication
- **Location Validation**: Coordinate bounds checking on GPS updates

### Password Security
- **Hashing**: bcrypt with 12 salt rounds
- **No Exposure**: Explicit column lists in all SELECT/RETURNING statements

### SQL Injection Prevention
- All database queries use parameterized statements

## App Store / Marketplace
The platform includes an integrated App Store for discovering and managing integrations:

### Access
- URL: `/appstore`
- Link available on homepage

### Integration Categories
- **Payments**: Stripe, PayPal
- **Analytics**: Google Analytics, Mixpanel
- **Marketing**: Mailchimp, HubSpot CRM
- **Shipping**: Google Maps, Shippo
- **Communication**: Twilio SMS, Slack
- **Productivity**: Zapier, QuickBooks

### Features
- Search and filter integrations by category
- Featured integrations showcase
- Install/uninstall flow with feature details
- Rating and review display

## Mobile App Publishing
To publish StreetDrop as a mobile app:

### iOS (App Store)
1. Create a mobile app version using React Native/Expo
2. Join Apple Developer Program ($99/year)
3. Build and test on Expo Go
4. Submit to TestFlight for beta testing
5. Complete App Store Connect listing (name, category, screenshots, privacy policy)
6. Submit for App Store review (1-2 days typical)

### Android (Google Play)
1. Create a mobile app version using React Native/Expo
2. Register for Google Play Console ($25 one-time)
3. Build APK/AAB with Expo
4. Create store listing with screenshots and descriptions
5. Submit for review and publish

### Requirements for Both Platforms
- Privacy policy URL
- App screenshots for various device sizes
- Age rating questionnaire
- App description and keywords

## Recent Changes
- 2026-01-17: Added App Store/Marketplace for integrations and add-ons
- 2026-01-17: Added proper login UI with password authentication to all portals
- 2026-01-17: Added Dropper Portal for walking/bicycle deliveries
- 2026-01-17: Added distance calculation and nearest driver matching
- 2026-01-17: Added notifications system API
- 2026-01-17: Added walking, scooter, skateboard vehicle types
- 2026-01-17: Added new business categories (rideshare, car rental, cannabis)
- 2026-01-17: Added map filter controls in admin portal
- 2026-01-17: Added JWT authentication and user registration/login
- 2026-01-17: Added Stripe payment integration
- 2026-01-17: Initial project setup with Express.js, WebSockets, and PostgreSQL
