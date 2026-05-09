import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';

export default function MenuPrincipal() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>CAIFT - Gestión</Text>
      
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => router.push('/registro' as any)} // <-- Solución aquí
      >
        <Text style={styles.cardIcon}>👤+</Text>
        <Text style={styles.cardText}>Nuevo Registro</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.card, { backgroundColor: '#007bff' }]} 
        onPress={() => router.push('/personas' as any)} // <-- Solución aquí
      >
        <Text style={styles.cardIcon}>📋</Text>
        <Text style={styles.cardText}>Lista de Personal</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', padding: 20 },
  titulo: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 40, color: '#333' },
  card: { 
    backgroundColor: '#28a745', 
    padding: 30, 
    borderRadius: 15, 
    marginBottom: 20, 
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cardIcon: { fontSize: 40, marginBottom: 10 },
  cardText: { color: '#fff', fontSize: 18, fontWeight: 'bold' }
});