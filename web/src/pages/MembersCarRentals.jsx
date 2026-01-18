import React from 'react';
import { Link } from 'react-router-dom';

export default function MembersCarRentals() {
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.iconWrap}>
          <span style={styles.icon}>🚘</span>
        </div>
        <h1 style={styles.title}>Car Rentals</h1>
        <p style={styles.subtitle}>Rent vehicles from our fleet</p>

        <div style={styles.comingSoon}>
          <span style={styles.badge}>Coming Soon</span>
          <p>Car rental services are coming to StreetDrop. Join as a member to get early access!</p>
        </div>

        <div style={styles.features}>
          <h3>What to expect:</h3>
          <ul>
            <li>Wide selection of vehicles</li>
            <li>Flexible rental periods</li>
            <li>Contactless pickup</li>
            <li>Insurance included</li>
          </ul>
        </div>

        <Link to="/join/member" style={styles.ctaBtn}>Join Waitlist</Link>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: 'calc(100vh - 60px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  card: {
    background: 'white',
    borderRadius: 20,
    padding: 40,
    width: '100%',
    maxWidth: 420,
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
  },
  iconWrap: {
    width: 80,
    height: 80,
    background: '#0ea5e9',
    borderRadius: 20,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px'
  },
  icon: {
    fontSize: 40
  },
  title: {
    fontSize: 24,
    fontWeight: 700,
    marginBottom: 8
  },
  subtitle: {
    color: '#64748b',
    marginBottom: 24
  },
  comingSoon: {
    background: '#e0f2fe',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24
  },
  badge: {
    background: '#0ea5e9',
    color: 'white',
    padding: '4px 12px',
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 600,
    display: 'inline-block',
    marginBottom: 12
  },
  features: {
    textAlign: 'left',
    background: '#f8fafc',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24
  },
  ctaBtn: {
    display: 'block',
    padding: 14,
    background: '#0ea5e9',
    color: 'white',
    borderRadius: 12,
    fontSize: 16,
    fontWeight: 600,
    textDecoration: 'none'
  }
};
