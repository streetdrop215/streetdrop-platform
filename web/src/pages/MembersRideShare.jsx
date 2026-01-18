import React from 'react';
import { Link } from 'react-router-dom';

export default function MembersRideShare() {
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.iconWrap}>
          <span style={styles.icon}>🚙</span>
        </div>
        <h1 style={styles.title}>Rideshare</h1>
        <p style={styles.subtitle}>Book rides with StreetDrop drivers</p>

        <div style={styles.comingSoon}>
          <span style={styles.badge}>Coming Soon</span>
          <p>We're working on bringing rideshare services to StreetDrop. Sign up as a member to be notified when it launches!</p>
        </div>

        <div style={styles.features}>
          <h3>What to expect:</h3>
          <ul>
            <li>Request rides on-demand</li>
            <li>Track your driver in real-time</li>
            <li>Cashless payments</li>
            <li>Rate your experience</li>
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
    background: '#ec4899',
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
    background: '#fef3c7',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24
  },
  badge: {
    background: '#f59e0b',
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
    background: '#ec4899',
    color: 'white',
    borderRadius: 12,
    fontSize: 16,
    fontWeight: 600,
    textDecoration: 'none'
  }
};
