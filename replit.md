# StreetDrop Platform

## Overview
StreetDrop is a comprehensive real-time delivery management platform with live GPS tracking, automated dispatch, and portals for admins, merchants, customers, and drivers.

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
  track.html  - Public live delivery tracking page
  owner.html  - Owner/creator payment dashboard (admin-protected)
  merchants-signup.html - Merchant signup page with business categories
  dropper.html - Walking/non-driving dropper portal with GPS and earnings
```

## Features
- **Live GPS Tracking**: Real-time driver location updates via WebSockets
- **Admin Dashboard**: Full platform control, manage all users and operations
- **Merchant Portal**: Create deliveries, track orders, view revenue analytics
- **Customer Portal**: Track deliveries, view history, rate drivers
- **Driver Portal**: Update status, share GPS location, manage deliveries
- **Public Tracking**: Anyone can track a delivery with a tracking code
- **Real-time Updates**: WebSocket-based live data synchronization
- **PostgreSQL Database**: Persistent storage with proper migrations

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
- `GET /track` - Public Tracking Page
- `GET /health` - Health check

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

### Deliveries API
- `GET /api/deliveries` - List all deliveries
- `POST /api/deliveries` - Create a delivery (with auto tracking code)
- `GET /api/deliveries/track/:code` - Track by tracking code
- `PATCH /api/deliveries/:id/status` - Update delivery status
- `POST /api/deliveries/:id/rate` - Rate a delivery

### Authentication API
- `POST /api/auth/register` - Register new user (customer, merchant, or driver)
- `POST /api/auth/login` - Login with email/password
- `GET /api/auth/me` - Get current user profile (requires JWT)
- `POST /api/auth/admin-login` - Admin login with API key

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
- `customers` - Customer profiles
- `merchants` - Business/merchant profiles
- `drivers` - Driver profiles with ratings and earnings
- `deliveries` - Delivery orders with tracking, pricing, and status
- `gps_locations` - Historical GPS tracking data
- `notifications` - System notifications

## Delivery Workflow
1. Merchant creates delivery order (auto-generates tracking code like SD12345678)
2. Admin/system assigns a driver
3. Driver picks up package (status: picked_up)
4. Driver in transit with live GPS (status: in_transit)
5. Driver completes delivery (status: delivered)
6. Customer rates the delivery

## Pricing
- Base fee: $5.00
- Per km rate: $1.50
- Driver earns 80% of delivery fee

## Authentication
The platform uses JWT-based authentication with bcrypt password hashing:
- Users (customers, merchants, drivers) register and login via the `/api/auth/*` endpoints
- Tokens expire after 7 days
- Admin access uses the ADMIN_API_KEY secret via `x-admin-api-key` header or admin JWT token
- Protected routes use `authenticateToken` middleware
- Optional auth uses `optionalAuth` middleware
- Admin-only routes use `adminAuth` middleware

## Recent Changes
- 2026-01-17: Added JWT authentication and user registration/login
- 2026-01-17: Added Stripe payment integration
- 2026-01-17: Added Customer Portal with delivery tracking and ratings
- 2026-01-17: Added Merchant Portal with order creation and analytics
- 2026-01-17: Added public tracking page with live driver location
- 2026-01-17: Added tracking codes and delivery pricing
- 2026-01-17: Added database migrations for new columns
- 2026-01-17: Initial project setup with Express.js, WebSockets, and PostgreSQL
