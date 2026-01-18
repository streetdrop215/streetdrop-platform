import React from 'react';

export default function Legal() {
  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.title}>Legal</h1>

        <section style={styles.section}>
          <h2>Privacy Policy</h2>
          <p>
            StreetDrop is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your personal information.
          </p>
          <h3>Information We Collect</h3>
          <ul>
            <li>Account information (name, email, phone)</li>
            <li>Location data for delivery tracking</li>
            <li>Payment information</li>
            <li>Usage data and analytics</li>
          </ul>
          <h3>How We Use Your Information</h3>
          <ul>
            <li>To provide and improve our services</li>
            <li>To process deliveries and payments</li>
            <li>To communicate with you about your account</li>
            <li>To ensure platform safety and security</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2>Terms of Service</h2>
          <p>
            By using StreetDrop, you agree to the following terms and conditions:
          </p>
          <h3>User Responsibilities</h3>
          <ul>
            <li>Provide accurate information</li>
            <li>Maintain account security</li>
            <li>Comply with all applicable laws</li>
            <li>Treat all users with respect</li>
          </ul>
          <h3>Driver/Dropper Requirements</h3>
          <ul>
            <li>Valid identification</li>
            <li>Background check approval</li>
            <li>Proper vehicle documentation (if applicable)</li>
            <li>Adherence to delivery guidelines</li>
          </ul>
        </section>

        <section style={styles.section}>
          <h2>Contact Us</h2>
          <p>
            If you have questions about our policies, please contact us at support@streetdrop.com
          </p>
        </section>
      </div>
    </div>
  );
}

const styles = {
  page: {
    background: '#f8fafc',
    minHeight: 'calc(100vh - 60px)'
  },
  container: {
    maxWidth: 800,
    margin: '0 auto',
    padding: '40px 20px'
  },
  title: {
    fontSize: 32,
    fontWeight: 700,
    marginBottom: 32,
    color: '#1e293b'
  },
  section: {
    background: 'white',
    borderRadius: 16,
    padding: 32,
    marginBottom: 24,
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
  }
};
