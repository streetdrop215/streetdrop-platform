import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Switch,
} from 'react-native';
import * as Location from 'expo-location';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export default function DriverHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(false);
  const [deliveries, setDeliveries] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [locationPermission, setLocationPermission] = useState(false);

  useEffect(() => {
    requestLocationPermission();
    loadDeliveries();
  }, []);

  const requestLocationPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setLocationPermission(status === 'granted');
  };

  const loadDeliveries = async () => {
    try {
      const data = await api.getDeliveries();
      const available = data.filter(
        (d) => d.status === 'pending' || d.status === 'assigned'
      );
      setDeliveries(available);
    } catch (error) {
      console.log('Failed to load deliveries');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDeliveries();
    setRefreshing(false);
  };

  const toggleOnline = async (value) => {
    setIsOnline(value);
    if (user?.id) {
      try {
        await api.updateDriverStatus(user.id, value ? 'available' : 'offline');
      } catch (error) {
        console.log('Failed to update status');
      }
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      assigned: '#3b82f6',
      picked_up: '#8b5cf6',
      in_transit: '#6366f1',
    };
    return colors[status] || '#64748b';
  };

  const renderDelivery = ({ item }) => (
    <TouchableOpacity
      style={styles.deliveryCard}
      onPress={() => navigation.navigate('ActiveDelivery', { delivery: item })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.trackingCode}>{item.tracking_code}</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.addressSection}>
        <View style={styles.addressRow}>
          <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
          <View style={styles.addressContent}>
            <Text style={styles.addressLabel}>Pickup</Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {item.pickup_address}
            </Text>
          </View>
        </View>
        <View style={styles.addressConnector} />
        <View style={styles.addressRow}>
          <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
          <View style={styles.addressContent}>
            <Text style={styles.addressLabel}>Dropoff</Text>
            <Text style={styles.addressText} numberOfLines={1}>
              {item.dropoff_address}
            </Text>
          </View>
        </View>
      </View>

      {item.total_price && (
        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Earn</Text>
          <Text style={styles.priceValue}>
            ${(parseFloat(item.total_price) * 0.8).toFixed(2)}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.statusBar}>
        <View style={styles.statusInfo}>
          <View style={[styles.statusDot, isOnline && styles.statusDotOnline]} />
          <Text style={styles.statusText}>{isOnline ? 'Online' : 'Offline'}</Text>
        </View>
        <Switch
          value={isOnline}
          onValueChange={toggleOnline}
          trackColor={{ false: '#e2e8f0', true: '#a5b4fc' }}
          thumbColor={isOnline ? '#6366f1' : '#f4f4f5'}
        />
      </View>

      {!locationPermission && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <Text style={styles.warningText}>
            Location permission needed for GPS tracking
          </Text>
          <TouchableOpacity onPress={requestLocationPermission}>
            <Text style={styles.warningAction}>Enable</Text>
          </TouchableOpacity>
        </View>
      )}

      {deliveries.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyTitle}>No Jobs Available</Text>
          <Text style={styles.emptyText}>
            {isOnline
              ? 'Check back soon for new delivery requests'
              : 'Go online to receive delivery requests'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={deliveries}
          renderItem={renderDelivery}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#94a3b8',
  },
  statusDotOnline: {
    backgroundColor: '#10b981',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    padding: 12,
    gap: 8,
  },
  warningIcon: {
    fontSize: 16,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#92400e',
  },
  warningAction: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#d97706',
  },
  listContent: {
    padding: 16,
  },
  deliveryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  trackingCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  addressSection: {
    marginBottom: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  addressConnector: {
    width: 2,
    height: 16,
    backgroundColor: '#e2e8f0',
    marginLeft: 5,
  },
  addressContent: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  addressText: {
    fontSize: 14,
    color: '#1e293b',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
  },
  priceLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
});
