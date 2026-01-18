import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

export default function EarningsScreen() {
  const { user } = useAuth();

  const stats = {
    totalEarnings: user?.total_earnings || 0,
    totalDeliveries: user?.total_deliveries || 0,
    rating: user?.rating || 0,
  };

  const recentPayouts = [
    { id: 1, date: 'Today', amount: 45.50, deliveries: 5 },
    { id: 2, date: 'Yesterday', amount: 62.00, deliveries: 7 },
    { id: 3, date: 'Mon, Jan 15', amount: 38.25, deliveries: 4 },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.earningsCard}>
        <Text style={styles.earningsLabel}>Total Earnings</Text>
        <Text style={styles.earningsAmount}>
          ${parseFloat(stats.totalEarnings).toFixed(2)}
        </Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.totalDeliveries}</Text>
            <Text style={styles.statLabel}>Deliveries</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{stats.rating.toFixed(1)}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>This Week</Text>
        <View style={styles.weekCard}>
          <View style={styles.weekRow}>
            <Text style={styles.weekLabel}>Earnings</Text>
            <Text style={styles.weekValue}>$145.75</Text>
          </View>
          <View style={styles.weekRow}>
            <Text style={styles.weekLabel}>Deliveries</Text>
            <Text style={styles.weekValue}>16</Text>
          </View>
          <View style={styles.weekRow}>
            <Text style={styles.weekLabel}>Hours Active</Text>
            <Text style={styles.weekValue}>12.5 hrs</Text>
          </View>
          <View style={styles.weekRow}>
            <Text style={styles.weekLabel}>Avg per Delivery</Text>
            <Text style={styles.weekValue}>$9.11</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        {recentPayouts.map((payout) => (
          <View key={payout.id} style={styles.payoutCard}>
            <View style={styles.payoutInfo}>
              <Text style={styles.payoutDate}>{payout.date}</Text>
              <Text style={styles.payoutDeliveries}>
                {payout.deliveries} deliveries
              </Text>
            </View>
            <Text style={styles.payoutAmount}>+${payout.amount.toFixed(2)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.tipCard}>
        <Text style={styles.tipIcon}>💡</Text>
        <View style={styles.tipContent}>
          <Text style={styles.tipTitle}>Boost Your Earnings</Text>
          <Text style={styles.tipText}>
            Complete more deliveries during peak hours (11AM-2PM, 5PM-9PM) to earn more!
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
    paddingBottom: 40,
  },
  earningsCard: {
    backgroundColor: '#6366f1',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  earningsLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  earningsAmount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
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
  weekCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  weekLabel: {
    fontSize: 15,
    color: '#64748b',
  },
  weekValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  payoutCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  payoutInfo: {
    flex: 1,
  },
  payoutDate: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  payoutDeliveries: {
    fontSize: 13,
    color: '#64748b',
  },
  payoutAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
  },
  tipCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  tipIcon: {
    fontSize: 24,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#92400e',
    marginBottom: 4,
  },
  tipText: {
    fontSize: 14,
    color: '#a16207',
    lineHeight: 20,
  },
});
