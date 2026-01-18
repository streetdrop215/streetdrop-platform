import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';

export default function CreatorDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsData, usersData, deliveriesData] = await Promise.all([
        api.getCreatorStats(),
        api.getUsers(),
        api.getCreatorDeliveries()
      ]);
      setStats(statsData);
      setUsers(usersData);
      setDeliveries(deliveriesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  const updateUserStatus = async (userId, status) => {
    try {
      await api.updateUserStatus(userId, status);
      loadData();
    } catch (error) {
      console.error('Failed to update user:', error);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>Creator Dashboard</h1>
        <p style={styles.subtitle}>Manage your StreetDrop platform</p>
      </div>

      <div style={styles.tabs}>
        {['overview', 'users', 'deliveries'].map((tab) => (
          <button
            key={tab}
            style={{ ...styles.tab, ...(activeTab === tab ? styles.tabActive : {}) }}
            onClick={() => setActiveTab(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && stats && (
        <div style={styles.statsGrid}>
          <div style={{ ...styles.statCard, background: '#6366f1' }}>
            <div style={styles.statValue}>{stats.totalDeliveries}</div>
            <div style={styles.statLabel}>Total Deliveries</div>
          </div>
          <div style={{ ...styles.statCard, background: '#10b981' }}>
            <div style={styles.statValue}>${stats.platformRevenue.toFixed(2)}</div>
            <div style={styles.statLabel}>Platform Revenue</div>
          </div>
          <div style={{ ...styles.statCard, background: '#f59e0b' }}>
            <div style={styles.statValue}>{stats.usersByRole?.merchant || 0}</div>
            <div style={styles.statLabel}>Merchants</div>
          </div>
          <div style={{ ...styles.statCard, background: '#8b5cf6' }}>
            <div style={styles.statValue}>{(stats.usersByRole?.driver || 0) + (stats.usersByRole?.dropper || 0)}</div>
            <div style={styles.statLabel}>Drivers/Droppers</div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td><span style={styles.roleBadge}>{user.role}</span></td>
                  <td><span style={{ ...styles.statusBadge, background: user.status === 'active' ? '#10b981' : '#f59e0b' }}>{user.status}</span></td>
                  <td>
                    {user.status === 'pending' && (
                      <button style={styles.approveBtn} onClick={() => updateUserStatus(user.id, 'active')}>
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'deliveries' && (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Tracking</th>
                <th>Merchant</th>
                <th>Driver</th>
                <th>Status</th>
                <th>Price</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((d) => (
                <tr key={d.id}>
                  <td>{d.tracking_code}</td>
                  <td>{d.business_name || d.merchant_name || '-'}</td>
                  <td>{d.driver_name || '-'}</td>
                  <td><span style={{ ...styles.statusBadge, background: d.status === 'delivered' ? '#10b981' : '#6366f1' }}>{d.status}</span></td>
                  <td>${parseFloat(d.total_price || 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    maxWidth: 1200,
    margin: '0 auto',
    padding: '40px 20px'
  },
  header: {
    marginBottom: 32
  },
  title: {
    fontSize: 32,
    fontWeight: 700,
    color: '#1e293b'
  },
  subtitle: {
    color: '#64748b'
  },
  tabs: {
    display: 'flex',
    gap: 8,
    marginBottom: 24
  },
  tab: {
    padding: '10px 20px',
    border: 'none',
    background: '#f1f5f9',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer'
  },
  tabActive: {
    background: '#6366f1',
    color: 'white'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 20
  },
  statCard: {
    borderRadius: 16,
    padding: 24,
    color: 'white'
  },
  statValue: {
    fontSize: 32,
    fontWeight: 700
  },
  statLabel: {
    fontSize: 14,
    opacity: 0.9
  },
  tableContainer: {
    background: 'white',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  roleBadge: {
    background: '#e0e7ff',
    color: '#4f46e5',
    padding: '4px 10px',
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 600
  },
  statusBadge: {
    color: 'white',
    padding: '4px 10px',
    borderRadius: 20,
    fontSize: 12,
    fontWeight: 600
  },
  approveBtn: {
    background: '#10b981',
    color: 'white',
    border: 'none',
    padding: '6px 12px',
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer'
  }
};
