import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function Home() {
  const [stats, setStats] = useState({ totalDeliveries: 0, activeDrivers: 0, merchants: 0 });

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error);
  }, []);

  return (
    <div style={styles.page}>
      <section style={styles.hero}>
        <h1 style={styles.heroTitle}>
          <span style={styles.logoIcon}>📦</span> StreetDrop
        </h1>
        <p style={styles.heroSubtitle}>
          On-demand delivery for everyone. Join as a member, merchant, or delivery partner.
        </p>
        <div style={styles.heroButtons}>
          <Link to="/join" style={styles.primaryBtn}>Get Started</Link>
          <Link to="/legal" style={styles.secondaryBtn}>Learn More</Link>
        </div>
      </section>

      <section style={styles.statsSection}>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.totalDeliveries.toLocaleString()}</div>
          <div style={styles.statLabel}>Deliveries</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.activeDrivers.toLocaleString()}</div>
          <div style={styles.statLabel}>Active Drivers</div>
        </div>
        <div style={styles.statCard}>
          <div style={styles.statValue}>{stats.merchants.toLocaleString()}</div>
          <div style={styles.statLabel}>Merchants</div>
        </div>
      </section>

      <section style={styles.features}>
        <h2 style={styles.sectionTitle}>Why StreetDrop?</h2>
        <div style={styles.featureGrid}>
          <div style={styles.featureCard}>
            <span style={styles.featureIcon}>🚀</span>
            <h3>Fast Delivery</h3>
            <p>Get your packages delivered in under an hour with our network of local drivers.</p>
          </div>
          <div style={styles.featureCard}>
            <span style={styles.featureIcon}>📍</span>
            <h3>Live Tracking</h3>
            <p>Track your delivery in real-time with GPS updates every few seconds.</p>
          </div>
          <div style={styles.featureCard}>
            <span style={styles.featureIcon}>💰</span>
            <h3>Earn Money</h3>
            <p>Join as a driver or dropper and earn on your own schedule.</p>
          </div>
          <div style={styles.featureCard}>
            <span style={styles.featureIcon}>🛡️</span>
            <h3>Secure</h3>
            <p>Secure payments and verified drivers for peace of mind.</p>
          </div>
        </div>
      </section>

      <footer style={styles.footer}>
        <p>&copy; {new Date().getFullYear()} StreetDrop. All rights reserved.</p>
        <div style={styles.footerLinks}>
          <Link to="/legal">Privacy Policy</Link>
          <Link to="/legal">Terms of Service</Link>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh'
  },
  hero: {
    textAlign: 'center',
    padding: '80px 20px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    color: 'white'
  },
  logoIcon: {
    fontSize: 48
  },
  heroTitle: {
    fontSize: '3rem',
    fontWeight: 700,
    marginBottom: 16
  },
  heroSubtitle: {
    fontSize: '1.25rem',
    opacity: 0.9,
    maxWidth: 500,
    margin: '0 auto 32px'
  },
  heroButtons: {
    display: 'flex',
    gap: 16,
    justifyContent: 'center',
    flexWrap: 'wrap'
  },
  primaryBtn: {
    background: 'white',
    color: '#6366f1',
    padding: '14px 32px',
    borderRadius: 12,
    fontWeight: 600,
    fontSize: 16,
    textDecoration: 'none'
  },
  secondaryBtn: {
    background: 'rgba(255,255,255,0.2)',
    color: 'white',
    padding: '14px 32px',
    borderRadius: 12,
    fontWeight: 600,
    fontSize: 16,
    textDecoration: 'none'
  },
  statsSection: {
    display: 'flex',
    justifyContent: 'center',
    gap: 24,
    padding: '40px 20px',
    flexWrap: 'wrap',
    marginTop: -40,
    position: 'relative',
    zIndex: 10
  },
  statCard: {
    background: 'white',
    borderRadius: 16,
    padding: '24px 40px',
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
  },
  statValue: {
    fontSize: 32,
    fontWeight: 700,
    color: '#6366f1'
  },
  statLabel: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4
  },
  features: {
    padding: '60px 20px',
    maxWidth: 1200,
    margin: '0 auto'
  },
  sectionTitle: {
    fontSize: '2rem',
    textAlign: 'center',
    marginBottom: 40,
    color: '#1e293b'
  },
  featureGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: 24
  },
  featureCard: {
    background: 'white',
    borderRadius: 16,
    padding: 24,
    textAlign: 'center'
  },
  featureIcon: {
    fontSize: 40,
    display: 'block',
    marginBottom: 12
  },
  footer: {
    textAlign: 'center',
    padding: '40px 20px',
    borderTop: '1px solid #e2e8f0',
    color: '#64748b'
  },
  footerLinks: {
    display: 'flex',
    justifyContent: 'center',
    gap: 24,
    marginTop: 12
  }
};
