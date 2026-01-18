import React from 'react';
import { Link } from 'react-router-dom';

export default function ButtonCard({ to, icon, title, description, color = '#6366f1' }) {
  return (
    <Link to={to} style={{ ...styles.card, borderColor: color }}>
      <div style={{ ...styles.iconWrap, background: color }}>
        <span style={styles.icon}>{icon}</span>
      </div>
      <div style={styles.content}>
        <h3 style={styles.title}>{title}</h3>
        {description && <p style={styles.description}>{description}</p>}
      </div>
      <span style={styles.arrow}>›</span>
    </Link>
  );
}

const styles = {
  card: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    background: 'white',
    borderRadius: 16,
    padding: 20,
    textDecoration: 'none',
    borderLeft: '4px solid',
    transition: 'transform 0.2s, box-shadow 0.2s',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  icon: {
    fontSize: 28
  },
  content: {
    flex: 1
  },
  title: {
    fontSize: 18,
    fontWeight: 600,
    color: '#1e293b',
    marginBottom: 4
  },
  description: {
    fontSize: 14,
    color: '#64748b',
    margin: 0
  },
  arrow: {
    fontSize: 28,
    color: '#cbd5e1'
  }
};
