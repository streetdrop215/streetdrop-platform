import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import api from '../../services/api';

export default function HomeScreen({ navigation }) {
  const [trackingCode, setTrackingCode] = useState('');
  const [recentDeliveries, setRecentDeliveries] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadDeliveries = async () => {
    try {
      const deliveries = await api.getDeliveries();
      setRecentDeliveries(deliveries.slice(0, 5));
    } catch (error) {
      console.log('Failed to load deliveries');
    }
  };

  useEffect(() => {
    loadDeliveries();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDeliveries();
    setRefreshing(false);
  };

  const handleTrack = () => {
    if (trackingCode.trim()) {
      navigation.navigate('TrackDelivery', { code: trackingCode.trim() });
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.trackingCard}>
        <Text style={styles.cardTitle}>Track Your Delivery</Text>
        <Text style={styles.cardSubtitle}>
          Enter your tracking code to see live updates
        </Text>
        <View style={styles.trackingInput}>
          <TextInput
            style={styles.input}
            placeholder="e.g. SD12345678"
            value={trackingCode}
            onChangeText={setTrackingCode}
            autoCapitalize="characters"
          />
          <TouchableOpacity style={styles.trackButton} onPress={handleTrack}>
            <Text style={styles.trackButtonText}>Track</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Deliveries</Text>
        {recentDeliveries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyText}>No deliveries yet</Text>
          </View>
        ) : (
          recentDeliveries.map((delivery) => (
            <TouchableOpacity
              key={delivery.id}
              style={styles.deliveryCard}
              onPress={() =>
                navigation.navigate('TrackDelivery', {
                  code: delivery.tracking_code,
                })
              }
            >
              <View style={styles.deliveryHeader}>
                <Text style={styles.trackingCodeText}>
                  {delivery.tracking_code}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(delivery.status) },
                  ]}
                >
                  <Text style={styles.statusText}>{delivery.status}</Text>
                </View>
              </View>
              <Text style={styles.deliveryAddress} numberOfLines={1}>
                To: {delivery.dropoff_address}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.helpCard}>
        <Text style={styles.helpIcon}>💬</Text>
        <View style={styles.helpContent}>
          <Text style={styles.helpTitle}>Need Help?</Text>
          <Text style={styles.helpText}>
            Contact support for any delivery issues
          </Text>
        </View>
      </View>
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
  trackingCard: {
    backgroundColor: '#6366f1',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 16,
  },
  trackingInput: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
  },
  trackButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 10,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  trackButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  emptyState: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: '#64748b',
  },
  deliveryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  deliveryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  trackingCodeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  deliveryAddress: {
    fontSize: 14,
    color: '#64748b',
  },
  helpCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  helpIcon: {
    fontSize: 32,
  },
  helpContent: {
    flex: 1,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  helpText: {
    fontSize: 14,
    color: '#64748b',
  },
});
