import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function FilterModal({ visible, onClose, onApply }: any) {
  const [km, setKm] = useState(10);
  const [gender, setGender] = useState("All");

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Filter Services</Text>

          <Text style={styles.label}>Max Distance: {km}km</Text>
          <View style={styles.row}>
            {[5, 10, 20, 50].map(val => (
              <TouchableOpacity 
                key={val} 
                style={[styles.chip, km === val && styles.activeChip]} 
                onPress={() => setKm(val)}
              >
                <Text style={km === val ? styles.activeText : styles.text}>{val}km</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Provider Gender</Text>
          <View style={styles.row}>
            {["All", "Male", "Female"].map(g => (
              <TouchableOpacity 
                key={g} 
                style={[styles.chip, gender === g && styles.activeChip]} 
                onPress={() => setGender(g)}
              >
                <Text style={gender === g ? styles.activeText : styles.text}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.applyBtn} onPress={() => onApply({ km, gender })}>
            <Text style={styles.applyText}>Apply Filters</Text>
          </TouchableOpacity>
          
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Text>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  container: { backgroundColor: '#fff', borderRadius: 15, padding: 20 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: '#163f66' },
  label: { fontWeight: '600', marginTop: 15, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  chip: { padding: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ccc' },
  activeChip: { backgroundColor: '#0A66C2', borderColor: '#0A66C2' },
  text: { color: '#000' },
  activeText: { color: '#fff' },
  applyBtn: { backgroundColor: '#0A66C2', padding: 15, borderRadius: 10, marginTop: 30 },
  applyText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' },
  closeBtn: { marginTop: 15, alignItems: 'center' }
});