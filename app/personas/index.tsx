import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  Image, 
  StyleSheet, 
  ActivityIndicator, 
  TouchableOpacity, 
  TextInput,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';

// 1. MOLDE DE TYPESCRIPT
interface Persona {
  id: number;
  nombres: string;
  apellidos: string;
  rol: string;
  cedula: string;
  imagen: string | null;
}

export default function ListaPersonas() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [cargando, setCargando] = useState(true);
  
  // ESTADOS PARA FILTROS Y BÚSQUEDA
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState<'TODOS' | 'ARB' | 'JUG'>('TODOS');
  
  const router = useRouter();

  const fetchPersonas = async () => {
    try {
      const response = await fetch('http://192.168.0.192:8000/api/personas/');
      const data = await response.json();
      
      // Soporte híbrido: Si Django envía un array normal, o si en el futuro
      // activas la paginación de DRF (que devuelve { results: [...] })
      const resultados = Array.isArray(data) ? data : data.results || [];
      setPersonas(resultados);
    } catch (error) {
      console.error(error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    fetchPersonas();
  }, []);

  // 2. MOTOR DE BÚSQUEDA Y FILTRADO INSTANTÁNEO
  // useMemo memoriza el resultado para no recalcular si no es necesario
  const personasFiltradas = useMemo(() => {
    return personas.filter((p) => {
      // Filtro por Rol
      const coincideRol = filtroRol === 'TODOS' || p.rol === filtroRol;
      
      // Filtro por Búsqueda (Nombres, Apellidos o Cédula)
      const termino = busqueda.toLowerCase();
      
      // ¡SOLUCIÓN AQUÍ! Usamos String() para forzar que los números se lean como texto
      // y || '' para proteger contra valores nulos o vacíos.
      const coincideBusqueda = 
        String(p.nombres || '').toLowerCase().includes(termino) ||
        String(p.apellidos || '').toLowerCase().includes(termino) ||
        String(p.cedula || '').includes(termino);

      return coincideRol && coincideBusqueda;
    });
  }, [personas, filtroRol, busqueda]);
  
  // 3. DISEÑO DE CADA TARJETA
  const renderItem = ({ item }: { item: Persona }) => (
    <TouchableOpacity 
      style={styles.itemContainer}
      onPress={() => router.push(`/personas/${item.id}` as any)} 
    >
      <Image 
        source={{ uri: item.imagen || 'https://via.placeholder.com/150' }} 
        style={styles.avatar} 
      />
      <View style={styles.info}>
        <Text style={styles.nombre}>{item.nombres} {item.apellidos}</Text>
        <Text style={styles.subtexto}>
          {item.rol === 'ARB' ? '⚖️ Árbitro' : '⚽ Jugador'} - CI: {item.cedula}
        </Text>
      </View>
      <Text style={styles.flecha}>〉</Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      
      {/* SECCIÓN SUPERIOR: Controles de Búsqueda y Filtros */}
      <View style={styles.header}>
        <TextInput
          style={styles.buscador}
          placeholder="🔍 Buscar por nombre o cédula..."
          value={busqueda}
          onChangeText={setBusqueda}
          clearButtonMode="always"
        />

        <View style={styles.tabsContainer}>
          <TouchableOpacity 
            style={[styles.tab, filtroRol === 'TODOS' && styles.tabActivo]}
            onPress={() => setFiltroRol('TODOS')}
          >
            <Text style={[styles.tabText, filtroRol === 'TODOS' && styles.tabTextActivo]}>Todos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, filtroRol === 'ARB' && styles.tabActivo]}
            onPress={() => setFiltroRol('ARB')}
          >
            <Text style={[styles.tabText, filtroRol === 'ARB' && styles.tabTextActivo]}>Árbitros</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, filtroRol === 'JUG' && styles.tabActivo]}
            onPress={() => setFiltroRol('JUG')}
          >
            <Text style={[styles.tabText, filtroRol === 'JUG' && styles.tabTextActivo]}>Jugadores</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SECCIÓN INFERIOR: La Lista Optimizada */}
      {cargando ? (
        <ActivityIndicator size="large" color="#007bff" style={{marginTop: 50}} />
      ) : personasFiltradas.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No se encontraron resultados.</Text>
        </View>
      ) : (
        <FlatList
          data={personasFiltradas}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 15 }}
          
          // --- CONFIGURACIÓN DE OPTIMIZACIÓN EXTREMA ---
          initialNumToRender={10}       // Solo dibuja 10 elementos al abrir la pantalla
          maxToRenderPerBatch={10}      // Dibuja de 10 en 10 al hacer scroll
          windowSize={5}                // Mantiene en memoria 2 pantallas arriba y 2 abajo
          removeClippedSubviews={true}  // ¡CLAVE! Destruye la interfaz gráfica de lo que no se ve
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  header: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    elevation: 2, // Sombra en Android
    shadowColor: '#000', // Sombra en iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  buscador: {
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 15,
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  tabActivo: {
    backgroundColor: '#007bff',
  },
  tabText: {
    fontWeight: '600',
    color: '#666',
  },
  tabTextActivo: {
    color: '#fff',
  },
  itemContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 15, 
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  avatar: { width: 55, height: 55, borderRadius: 27.5, backgroundColor: '#eee' },
  info: { flex: 1, marginLeft: 15 },
  nombre: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 3 },
  subtexto: { fontSize: 13, color: '#666' },
  flecha: { fontSize: 18, color: '#ccc', fontWeight: 'bold' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#888', fontStyle: 'italic' }
});