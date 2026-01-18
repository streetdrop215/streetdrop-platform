import React from 'react';
import ButtonCard from '../components/ButtonCard';

export default function JoinHub() {
  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>Join StreetDrop</h1>
        <p style={styles.subtitle}>Choose how you want to be part of our community</p>
      </div>

      <div style={styles.grid}>
        <ButtonCard
          to="/join/member"
          icon="👤"
          title="Join as Member"
          description="Track deliveries and access member benefits"
          color="#10b981"
        />
        <ButtonCard
          to="/join/merchant"
          icon="🏪"
          title="Join as Merchant"
          description="Send packages and grow your business"
          color="#f59e0b"
        />
        <ButtonCard
          to="/join/dropper/walking"
          icon="🚶"
          title="Dropper (Walking)"
          description="Deliver on foot in your neighborhood"
          color="#8b5cf6"
        />
        <ButtonCard
          to="/join/dropper/bike"
          icon="🚲"
          title="Dropper (Bike)"
          description="Deliver by bicycle in your area"
          color="#06b6d4"
        />
        <ButtonCard
          to="/join/driver"
          icon="🚗"
          title="Join as Driver"
          description="Drive and deliver with your vehicle"
          color="#6366f1"
        />
      </div>

      <div style={styles.memberServices}>
        <h2 style={styles.servicesTitle}>Member Services</h2>
        <div style={styles.servicesGrid}>
          <ButtonCard
            to="/members/rideshare"
            icon="🚙"
            title="Rideshare"
            description="Book rides with StreetDrop drivers"
            color="#ec4899"
          />
          <ButtonCard
            to="/members/car-rentals"
            icon="🚘"
            title="Car Rentals"
            description="Rent vehicles from our fleet"
            color="#0ea5e9"
          />
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    maxWidth: 800,
    margin: '0 auto',
    padding: '40px 20px'
  },
  header: {
    textAlign: 'center',
    marginBottom: 40
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 700,
    color: '#1e293b',
    marginBottom: 8
  },
  subtitle: {
    fontSize: '1.125rem',
    color: '#64748b'
  },
  grid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16
  },
  memberServices: {
    marginTop: 48,
    paddingTop: 32,
    borderTop: '2px solid #e2e8f0'
  },
  servicesTitle: {
    fontSize: '1.5rem',
    fontWeight: 600,
    color: '#1e293b',
    marginBottom: 20,
    textAlign: 'center'
  },
  servicesGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16
  }
};
