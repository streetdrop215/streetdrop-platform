import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import api from '../../services/api';
import websocket from '../../services/websocket';
import { useAuth } from '../../contexts/AuthContext';

export default function ActiveDeliveryScreen({ route, navigation }) {
  const { user } = useAuth();
  const delivery = route?.params?.delivery;
  const [currentStatus, setCurrentStatus] = useState(delivery?.status || 'assigned');
  const [isTracking, setIsTracking] = useState(false);
  const [location, setLocation] = useState(null);
  const locationSubscription = useRef(null);

  useEffect(() => {
    websocket.connect();
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (isTracking) {
      startLocationTracking();
    } else {
      stopLocationTracking();
    }
  }, [isTracking]);

  const startLocationTracking = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Location permission is required for tracking');
      setIsTracking(false);
      return;
    }

    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: 50,
        timeInterval: 10000,
      },
      (loc) => {
        setLocation(loc.coords);
        if (user?.id) {
          websocket.sendGPSUpdate(user.id, loc.coords.latitude, loc.coords.longitude);
        }
      }
    );
  };

  const stopLocationTracking = () => {
    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }
  };

  const updateStatus = async (newStatus) => {
    if (!delivery?.id) return;

    try {
      await api.updateDeliveryStatus(delivery.id, newStatus);
      setCurrentStatus(newStatus);

      if (newStatus === 'in_transit') {
        setIsTracking(true);
      } else if (newStatus === 'delivered') {
        setIsTracking(false);
        Alert.alert('Success', 'Delivery completed!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const getNextStatus = () => {
    const statusFlow = {
      assigned: { next: 'picked_up', label: 'Mark as Picked Up' },
      picked_up: { next: 'in_transit', label: 'Start Delivery' },
      in_transit: { next: 'delivered', label: 'Complete Delivery' },
    };
    return statusFlow[currentStatus];
  };

  const getStatusColor = (status) => {
    const colors = {
      assigned: '#3b82f6',
      picked_up: '#8b5cf6',
      in_transit: '#6366f1',
      delivered: '#10b981',
    };
    return colors[status] || '#64748b';
  };

  if (!delivery) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📦</Text>
        <Text style={styles.emptyTitle}>No Active Delivery</Text>
        <Text style={styles.emptyText}>Accept a job to get started</Text>
      </View>
    );
  }

  const nextAction = getNextStatus();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.trackingCode}>{delivery.tracking_code}</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: getStatusColor(currentStatus) }]}
        >
          <Text style={styles.statusBadgeText}>{currentStatus.replace('_', ' ')}</Text>
        </View>
      </View>

      {isTracking && location && (
        <View style={styles.trackingCard}>
          <Text style={styles.trackingIcon}>📍</Text>
          <View style={styles.trackingInfo}>
            <Text style={styles.trackingTitle}>GPS Active</Text>
            <Text style={styles.trackingText}>
              {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.addressCard}>
        <View style={styles.addressSection}>
          <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
          <View style={styles.addressContent}>
            <Text style={styles.addressLabel}>PICKUP</Text>
            <Text style={styles.addressText}>{delivery.pickup_address}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.addressSection}>
          <View style={[styles.dot, { backgroundColor: '#ef4444' }]} />
          <View style={styles.addressContent}>
            <Text style={styles.addressLabel}>DROPOFF</Text>
            <Text style={styles.addressText}>{delivery.dropoff_address}</Text>
          </View>
        </View>
      </View>

      {delivery.package_description && (
        <View style={styles.packageCard}>
          <Text style={styles.packageLabel}>Package Details</Text>
          <Text style={styles.packageText}>{delivery.package_description}</Text>
          {delivery.package_size && (
            <View style={styles.packageSize}>
              <Text style={styles.packageSizeText}>{delivery.package_size}</Text>
            </View>
          )}
        </View>
      )}

      {delivery.customer_name && (
        <View style={styles.customerCard}>
          <Text style={styles.customerIcon}>👤</Text>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>{delivery.customer_name}</Text>
            <Text style={styles.customerLabel}>Customer</Text>
          </View>
        </View>
      )}

      {delivery.total_price && (
        <View style={styles.earningsCard}>
          <Text style={styles.earningsLabel}>Your Earnings</Text>
          <Text style={styles.earningsValue}>
            ${(parseFloat(delivery.total_price) * 0.8).toFixed(2)}
          </Text>
        </View>
      )}

      {nextAction && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => updateStatus(nextAction.next)}
        >
          <Text style={styles.actionButtonText}>{nextAction.label}</Text>
        </TouchableOpacity>
      )}

      {currentStatus !== 'delivered' && (
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() =>
            Alert.alert('Cancel Delivery', 'Are you sure you want to cancel?', [
              { text: 'No', style: 'cancel' },
              { text: 'Yes', onPress: () => navigation.goBack() },
            ])
          }
        >
          <Text style={styles.cancelButtonText}>Cancel Delivery</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  content: {
    padding: 16,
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  trackingCode: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  trackingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    gap: 12,
  },
  trackingIcon: {
    fontSize: 24,
  },
  trackingInfo: {
    flex: 1,
  },
  trackingTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#166534',
  },
  trackingText: {
    fontSize: 12,
    color: '#15803d',
  },
  addressCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  addressSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 2,
  },
  addressContent: {
    flex: 1,
  },
  addressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 15,
    color: '#1e293b',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 16,
  },
  packageCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  packageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  packageText: {
    fontSize: 15,
    color: '#1e293b',
  },
  packageSize: {
    backgroundColor: '#f1f5f9',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  packageSizeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
  },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 12,
  },
  customerIcon: {
    fontSize: 32,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  customerLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  earningsCard: {
    backgroundColor: '#10b981',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  earningsLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  earningsValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  actionButton: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
});
