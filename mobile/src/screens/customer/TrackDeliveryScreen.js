import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import api from '../../services/api';

export default function TrackDeliveryScreen({ route }) {
  const initialCode = route?.params?.code || '';
  const [trackingCode, setTrackingCode] = useState(initialCode);
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialCode) {
      handleTrack();
    }
  }, []);

  const handleTrack = async () => {
    if (!trackingCode.trim()) {
      Alert.alert('Error', 'Please enter a tracking code');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await api.getDeliveryByTracking(trackingCode.trim());
      setDelivery(data);
    } catch (err) {
      setError('Delivery not found. Please check your tracking code.');
      setDelivery(null);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      assigned: '#3b82f6',
      picked_up: '#8b5cf6',
      in_transit: '#6366f1',
      delivered: '#10b981',
      cancelled: '#ef4444',
    };
    return colors[status] || '#64748b';
  };

  const getStatusStep = (status) => {
    const steps = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'];
    return steps.indexOf(status);
  };

  const statusSteps = [
    { key: 'pending', label: 'Order Placed', icon: '📝' },
    { key: 'assigned', label: 'Driver Assigned', icon: '👤' },
    { key: 'picked_up', label: 'Picked Up', icon: '📦' },
    { key: 'in_transit', label: 'In Transit', icon: '🚗' },
    { key: 'delivered', label: 'Delivered', icon: '✅' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.searchBox}>
        <TextInput
          style={styles.input}
          placeholder="Enter tracking code"
          value={trackingCode}
          onChangeText={setTrackingCode}
          autoCapitalize="characters"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleTrack}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.searchButtonText}>Track</Text>
          )}
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {delivery && (
        <View style={styles.deliveryInfo}>
          <View style={styles.header}>
            <Text style={styles.trackingCodeText}>{delivery.tracking_code}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(delivery.status) },
              ]}
            >
              <Text style={styles.statusBadgeText}>{delivery.status}</Text>
            </View>
          </View>

          <View style={styles.timeline}>
            {statusSteps.map((step, index) => {
              const currentStep = getStatusStep(delivery.status);
              const isCompleted = index <= currentStep;
              const isActive = index === currentStep;

              return (
                <View key={step.key} style={styles.timelineItem}>
                  <View
                    style={[
                      styles.timelineDot,
                      isCompleted && styles.timelineDotCompleted,
                      isActive && styles.timelineDotActive,
                    ]}
                  >
                    <Text style={styles.timelineIcon}>{step.icon}</Text>
                  </View>
                  {index < statusSteps.length - 1 && (
                    <View
                      style={[
                        styles.timelineLine,
                        isCompleted && styles.timelineLineCompleted,
                      ]}
                    />
                  )}
                  <Text
                    style={[
                      styles.timelineLabel,
                      isCompleted && styles.timelineLabelCompleted,
                    ]}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.addressSection}>
            <View style={styles.addressCard}>
              <Text style={styles.addressLabel}>Pickup</Text>
              <Text style={styles.addressText}>{delivery.pickup_address}</Text>
            </View>
            <View style={styles.addressCard}>
              <Text style={styles.addressLabel}>Dropoff</Text>
              <Text style={styles.addressText}>{delivery.dropoff_address}</Text>
            </View>
          </View>

          {delivery.driver_name && (
            <View style={styles.driverCard}>
              <Text style={styles.driverIcon}>🚗</Text>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{delivery.driver_name}</Text>
                <Text style={styles.driverLabel}>Your Driver</Text>
              </View>
            </View>
          )}
        </View>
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
  searchBox: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchButton: {
    backgroundColor: '#6366f1',
    borderRadius: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  errorText: {
    color: '#dc2626',
    textAlign: 'center',
  },
  deliveryInfo: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  trackingCodeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  timeline: {
    marginBottom: 24,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  timelineDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotCompleted: {
    backgroundColor: '#dcfce7',
  },
  timelineDotActive: {
    backgroundColor: '#6366f1',
  },
  timelineIcon: {
    fontSize: 18,
  },
  timelineLine: {
    position: 'absolute',
    left: 19,
    top: 40,
    width: 2,
    height: 24,
    backgroundColor: '#e2e8f0',
  },
  timelineLineCompleted: {
    backgroundColor: '#10b981',
  },
  timelineLabel: {
    marginLeft: 16,
    fontSize: 16,
    color: '#64748b',
  },
  timelineLabelCompleted: {
    color: '#1e293b',
    fontWeight: '600',
  },
  addressSection: {
    gap: 12,
    marginBottom: 16,
  },
  addressCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
  },
  addressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 15,
    color: '#1e293b',
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  driverIcon: {
    fontSize: 32,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  driverLabel: {
    fontSize: 13,
    color: '#6366f1',
  },
});
