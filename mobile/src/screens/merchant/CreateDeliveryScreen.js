import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export default function CreateDeliveryScreen({ navigation }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    pickupAddress: '',
    dropoffAddress: '',
    customerName: '',
    customerPhone: '',
    packageDescription: '',
    packageSize: 'medium',
    notes: '',
  });

  const packageSizes = [
    { key: 'small', label: 'Small', icon: '📦' },
    { key: 'medium', label: 'Medium', icon: '📦' },
    { key: 'large', label: 'Large', icon: '📦' },
    { key: 'xlarge', label: 'X-Large', icon: '🚚' },
  ];

  const updateForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.pickupAddress || !form.dropoffAddress) {
      Alert.alert('Error', 'Please enter pickup and dropoff addresses');
      return;
    }

    if (!form.customerName) {
      Alert.alert('Error', 'Please enter customer name');
      return;
    }

    setLoading(true);
    try {
      const deliveryData = {
        merchant_id: user?.id,
        pickup_address: form.pickupAddress,
        dropoff_address: form.dropoffAddress,
        customer_name: form.customerName,
        customer_phone: form.customerPhone,
        package_description: form.packageDescription,
        package_size: form.packageSize,
        notes: form.notes,
      };

      const result = await api.createDelivery(deliveryData);

      Alert.alert(
        'Success',
        `Delivery created!\nTracking Code: ${result.tracking_code}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setForm({
                pickupAddress: '',
                dropoffAddress: '',
                customerName: '',
                customerPhone: '',
                packageDescription: '',
                packageSize: 'medium',
                notes: '',
              });
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to create delivery');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.sectionTitle}>Addresses</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Pickup Address *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter pickup location"
          value={form.pickupAddress}
          onChangeText={(v) => updateForm('pickupAddress', v)}
          multiline
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Dropoff Address *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter delivery destination"
          value={form.dropoffAddress}
          onChangeText={(v) => updateForm('dropoffAddress', v)}
          multiline
        />
      </View>

      <Text style={styles.sectionTitle}>Customer Info</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Customer Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Recipient's name"
          value={form.customerName}
          onChangeText={(v) => updateForm('customerName', v)}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Customer Phone</Text>
        <TextInput
          style={styles.input}
          placeholder="Phone number"
          value={form.customerPhone}
          onChangeText={(v) => updateForm('customerPhone', v)}
          keyboardType="phone-pad"
        />
      </View>

      <Text style={styles.sectionTitle}>Package Details</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Package Size</Text>
        <View style={styles.sizeButtons}>
          {packageSizes.map((size) => (
            <TouchableOpacity
              key={size.key}
              style={[
                styles.sizeButton,
                form.packageSize === size.key && styles.sizeButtonActive,
              ]}
              onPress={() => updateForm('packageSize', size.key)}
            >
              <Text style={styles.sizeIcon}>{size.icon}</Text>
              <Text
                style={[
                  styles.sizeLabel,
                  form.packageSize === size.key && styles.sizeLabelActive,
                ]}
              >
                {size.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="What's being delivered?"
          value={form.packageDescription}
          onChangeText={(v) => updateForm('packageDescription', v)}
          multiline
          numberOfLines={3}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Delivery Notes</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Special instructions for the driver"
          value={form.notes}
          onChangeText={(v) => updateForm('notes', v)}
          multiline
          numberOfLines={2}
        />
      </View>

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitButtonText}>Create Delivery</Text>
        )}
      </TouchableOpacity>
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  sizeButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  sizeButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  sizeButtonActive: {
    borderColor: '#6366f1',
    backgroundColor: '#eef2ff',
  },
  sizeIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  sizeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  sizeLabelActive: {
    color: '#6366f1',
  },
  submitButton: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
