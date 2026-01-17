# StreetDrop Platform

## Overview
StreetDrop is a real-time delivery management platform with live GPS tracking, automated dispatch, and comprehensive admin tools for managing drivers and deliveries.

## Project Structure
```
src/
  index.js    - Main Express server with WebSocket support
  db.js       - PostgreSQL database connection and schema
public/
  index.html  - Homepage with stats and live map
  admin.html  - Admin dashboard for managing drivers and deliveries
  driver.html - Driver portal for GPS tracking and delivery management
```

## Features
- **Live GPS Tracking**: Real-time driver location updates via WebSockets
- **Admin Dashboard**: Manage drivers, create deliveries, view live map
- **Driver Portal**: Update status, share GPS location, manage assigned deliveries
- **Real-time Updates**: WebSocket-based live data synchronization
- **PostgreSQL Database**: Persistent storage for drivers, deliveries, and GPS history

## Running the Project
- **Development**: `npm run start`
- The API runs on port 5000

## API Endpoints
- `GET /` - Homepage
- `GET /admin` - Admin Dashboard
- `GET /driver` - Driver Portal
- `GET /health` - Health check
- `GET /api/drivers` - List all drivers
- `POST /api/drivers` - Create a driver
- `PATCH /api/drivers/:id/status` - Update driver status
- `GET /api/deliveries` - List all deliveries
- `POST /api/deliveries` - Create a delivery
- `PATCH /api/deliveries/:id/status` - Update delivery status
- `GET /api/locations/latest` - Get latest GPS locations for all drivers
- `GET /api/stats` - Get dashboard statistics

## WebSocket Events
- `gps_update` - Driver sends GPS location update
- `driver_location` - Broadcast driver location to all clients
- `new_delivery` - Broadcast new delivery creation
- `delivery_status` - Broadcast delivery status change

## Database Tables
- `drivers` - Driver profiles and status
- `deliveries` - Delivery orders with pickup/dropoff locations
- `gps_locations` - Historical GPS tracking data

## Recent Changes
- 2026-01-17: Added pgcrypto extension for UUID generation
- 2026-01-17: Added driver validation for GPS updates
- 2026-01-17: Built Admin Dashboard with live map and driver/delivery management
- 2026-01-17: Built Driver Portal with GPS tracking and delivery management
- 2026-01-17: Initial project setup with Express.js, WebSockets, and PostgreSQL
