import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export default function Nav() {
  const user = api.getUser();
  const navigate = useNavigate();

  const handleLogout = () => {
    api.logout();
    navigate('/');
  };

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        <Link to="/" style={styles.logo}>
          <span style={styles.logoIcon}>📦</span>
          <span style={styles.logoText}>StreetDrop</span>
        </Link>

        <div style={styles.links}>
          {user ? (
            <>
              <span style={styles.userName}>Hi, {user.name}</span>
              {user.role === 'creator' && (
                <Link to="/creator/dashboard" style={styles.link}>Dashboard</Link>
              )}
              <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/join" style={styles.link}>Join</Link>
              <Link to="/creator/login" style={styles.loginBtn}>Creator Login</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    background: 'white',
    borderBottom: '1px solid #e2e8f0',
    padding: '12px 0',
    position: 'sticky',
    top: 0,
    zIndex: 100
  },
  container: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    textDecoration: 'none'
  },
  logoIcon: {
    fontSize: 28
  },
  logoText: {
    fontSize: 22,
    fontWeight: 700,
    color: '#1e293b'
  },
  links: {
    display: 'flex',
    alignItems: 'center',
    gap: 16
  },
  link: {
    color: '#475569',
    textDecoration: 'none',
    fontWeight: 500
  },
  userName: {
    color: '#64748b',
    fontSize: 14
  },
  loginBtn: {
    background: '#6366f1',
    color: 'white',
    padding: '8px 16px',
    borderRadius: 8,
    textDecoration: 'none',
    fontWeight: 600,
    fontSize: 14
  },
  logoutBtn: {
    background: '#f1f5f9',
    border: 'none',
    padding: '8px 16px',
    borderRadius: 8,
    fontWeight: 600,
    fontSize: 14,
    color: '#64748b',
    cursor: 'pointer'
  }
};
