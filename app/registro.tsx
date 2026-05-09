import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  Alert, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system/legacy';

export default function RegistroScreen() {
  const [rol, setRol] = useState<'JUG' | 'ARB'>('JUG');
  const [nombres, setNombres] = useState<string>('');
  const [apellidos, setApellidos] = useState<string>('');
  const [nacionalidad, setNacionalidad] = useState<'V' | 'E'>('V');
  const [cedula, setCedula] = useState<string>('');
  const [fechaNacimiento, setFechaNacimiento] = useState<string>(''); 
  const [genero, setGenero] = useState<'M' | 'F'>('M');
  const [categoriaArbitro, setCategoriaArbitro] = useState<'A' | 'B' | 'C' | 'D' | ''>('');
  const [telefono, setTelefono] = useState<string>('');
  const [estadoResidencia, setEstadoResidencia] = useState<string>('');
  const [ciudad, setCiudad] = useState<string>('');
  const [direccion, setDireccion] = useState<string>('');
  
  const [imagen, setImagen] = useState<string | null>(null);
  const [cargando, setCargando] = useState<boolean>(false);

  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [dateObj, setDateObj] = useState<Date>(new Date());

  const [colorFondo, setColorFondo] = useState<'white' | '#007bff'>('white');
  const [procesandoFondo, setProcesandoFondo] = useState<boolean>(false);

  const onChangeDate = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (event.type === 'set' && selectedDate) {
      setDateObj(selectedDate);
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      setFechaNacimiento(`${year}-${month}-${day}`);
    }
  };

  const calcularEdad = (fecha: string) => {
    if (!fecha) return null;
    const hoy = new Date();
    const cumpleanos = new Date(fecha);
    let edad = hoy.getFullYear() - cumpleanos.getFullYear();
    const m = hoy.getMonth() - cumpleanos.getMonth();
    
    if (m < 0 || (m === 0 && hoy.getDate() < cumpleanos.getDate())) {
      edad--;
    }
    return edad;
  };

 // ==========================================
  // --- LÓGICA DE FOTOGRAFÍA (Cámara y Galería) ---
  // ==========================================
  
  const procesarFondoImagen = async (uriLocal: string) => {
    setImagen(uriLocal); 
    setProcesandoFondo(true);

    const formData = new FormData();
    formData.append('size', 'auto');
    const filename = uriLocal.split('/').pop() || 'foto.jpg';
    formData.append('image_file', { uri: uriLocal, name: filename, type: 'image/jpeg' } as any);

    try {
      const response = await fetch('https://api.remove.bg/v1.0/removebg', {
        method: 'POST',
        headers: {
          'X-Api-Key': 'VvbCn7BMM2tncotJ5BydAEqU', // TU API KEY
        },
        body: formData,
      });

      if (response.ok) {
        const blob = await response.blob();
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64data = reader.result as string;
          const base64Code = base64data.split(',')[1];
          const fileUri = FileSystem.cacheDirectory + `foto_registro_${Date.now()}.png`;
          await FileSystem.writeAsStringAsync(fileUri, base64Code, { encoding: 'base64' });
          setImagen(fileUri); 
        };
      } else {
        Alert.alert('Aviso', 'No se pudo quitar el fondo automáticamente.');
      }
    } catch (error) {
      Alert.alert('Error de Red', 'Fallo al contactar al servidor de fondos.');
    } finally {
      setProcesandoFondo(false);
    }
  };

  const tomarFoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permiso denegado', 'Necesitas dar permiso para usar la cámara.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], 
      quality: 0.7, 
    });
    if (!result.canceled) {
      procesarFondoImagen(result.assets[0].uri);
    }
  };

  const elegirDeGaleria = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permiso denegado', 'Necesitas dar permiso para acceder a tus fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1], 
      quality: 0.7, 
    });
    if (!result.canceled) {
      procesarFondoImagen(result.assets[0].uri);
    }
  };

  const mostrarOpcionesImagen = () => {
    Alert.alert(
      "Fotografía de Perfil",
      "Elige de dónde quieres obtener la foto",
      [
        { text: "Tomar con la Cámara", onPress: tomarFoto },
        { text: "Elegir de la Galería", onPress: elegirDeGaleria },
        { text: "Cancelar", style: "cancel" }
      ]
    );
  };

  const registrarPersona = async () => {
    if (!nombres || !apellidos || !cedula || !fechaNacimiento) {
      Alert.alert('Error', 'Nombres, apellidos, cédula y fecha de nacimiento son obligatorios.');
      return;
    }

    if (rol === 'ARB' && !categoriaArbitro) {
      Alert.alert('Error', 'Debe seleccionar una categoría para el árbitro.');
      return;
    }

    setCargando(true);

    const formData = new FormData();
    formData.append('rol', rol);
    formData.append('nombres', nombres);
    formData.append('apellidos', apellidos);
    formData.append('nacionalidad', nacionalidad);
    formData.append('cedula', cedula);
    formData.append('fecha_nacimiento', fechaNacimiento);
    formData.append('genero', genero);
    
    if (telefono) formData.append('telefono', telefono);
    if (estadoResidencia) formData.append('estado_residencia', estadoResidencia);
    if (ciudad) formData.append('ciudad', ciudad);
    if (direccion) formData.append('direccion', direccion);
    
    formData.append('status', 'True'); // ¡Mejor usar 'True' con T mayúscula para Python!

    if (rol === 'ARB' && categoriaArbitro) {
      formData.append('categoria_arbitro', categoriaArbitro);
    }

    // --- ¡NUEVO! Empaquetado optimizado para archivos físicos ---
    if (imagen) {
      const filename = imagen.split('/').pop() || `perfil_${cedula}.png`;
      formData.append('imagen', {
        uri: imagen,
        name: filename,
        type: 'image/png', // Remove.bg siempre devuelve PNG
      } as any); 
    }

    try {
      const response = await fetch('http://192.168.0.192:8000/api/personas/', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        Alert.alert('¡Éxito!', 'Persona registrada correctamente en el sistema.');
        setRol('JUG'); setNombres(''); setApellidos(''); setNacionalidad('V');
        setCedula(''); setFechaNacimiento(''); setGenero('M'); setCategoriaArbitro('');
        setTelefono(''); setEstadoResidencia(''); setCiudad(''); setDireccion('');
        setImagen(null);
        setDateObj(new Date()); 
      } else {
        // --- ¡NUEVO! Mostrar el error exacto de Django ---
        const errorData = await response.json();
        console.log("Error de Django:", errorData);
        // Esto te mostrará un mensaje en pantalla diciendo qué campo falló
        Alert.alert('Django rechazó los datos:', JSON.stringify(errorData, null, 2));
      }
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error Crítico', error.message || 'No se pudo conectar con Django.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        <Text style={styles.titulo}>Registro Deportivo</Text>

        {/* --- ROL --- */}
        <Text style={styles.sectionTitle}>1. Selección de Rol</Text>
        <View style={styles.rowContainer}>
          <TouchableOpacity style={[styles.btnOpcion, rol === 'JUG' && styles.btnActivo]} onPress={() => setRol('JUG')}>
            <Text style={[styles.textoOpcion, rol === 'JUG' && styles.textoActivo]}>Jugador</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnOpcion, rol === 'ARB' && styles.btnActivo]} onPress={() => setRol('ARB')}>
            <Text style={[styles.textoOpcion, rol === 'ARB' && styles.textoActivo]}>Árbitro</Text>
          </TouchableOpacity>
        </View>

        {rol === 'ARB' && (
          <View style={styles.subSeccion}>
            <Text style={styles.label}>Categoría del Árbitro *</Text>
            <View style={styles.rowContainer}>
              {['A', 'B', 'C', 'D'].map((cat) => (
                <TouchableOpacity 
                  key={cat}
                  style={[styles.btnOpcionPequeño, categoriaArbitro === cat && styles.btnActivo]} 
                  onPress={() => setCategoriaArbitro(cat as any)}
                >
                  <Text style={[styles.textoOpcion, categoriaArbitro === cat && styles.textoActivo]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>2. Fotografía</Text>
        <View style={styles.fotoContainer}>
          
          {imagen ? (
            <View style={[styles.imagenPreviewContainer, { backgroundColor: colorFondo }]}>
              <Image source={{ uri: imagen }} style={styles.imagenPreview} />
              {procesandoFondo && (
                <View style={styles.procesandoOverlay}>
                  <ActivityIndicator size="large" color="#007bff" />
                  <Text style={styles.procesandoTexto}>Recortando...</Text>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.imagenPlaceholder}>
              <Text style={{color: '#888'}}>Sin Foto</Text>
            </View>
          )}

          <TouchableOpacity style={styles.fotoBtn} onPress={mostrarOpcionesImagen}>
            <Text style={styles.fotoBtnTexto}>{imagen ? "Cambiar Foto" : "Seleccionar Fotografía"}</Text>
          </TouchableOpacity>

          {imagen && !procesandoFondo && (
            <View style={styles.selectorColorContainer}>
              <Text style={styles.label}>Fondo:</Text>
              <TouchableOpacity 
                style={[styles.btnColor, { backgroundColor: 'white' }, colorFondo === 'white' && styles.btnColorActivo]} 
                onPress={() => setColorFondo('white')}
              />
              <TouchableOpacity 
                style={[styles.btnColor, { backgroundColor: '#007bff' }, colorFondo === '#007bff' && styles.btnColorActivo]} 
                onPress={() => setColorFondo('#007bff')}
              />
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>3. Datos Personales</Text>
        
        <Text style={styles.label}>Nombres *</Text>
        <TextInput style={styles.input} placeholder="Ej: Juan" value={nombres} onChangeText={setNombres} />

        <Text style={styles.label}>Apellidos *</Text>
        <TextInput style={styles.input} placeholder="Ej: Pérez" value={apellidos} onChangeText={setApellidos} />

        <Text style={styles.label}>Nacionalidad e Identificación *</Text>
        <View style={styles.inputRow}>
          <TouchableOpacity style={[styles.btnNacionalidad, nacionalidad === 'V' && styles.btnActivo]} onPress={() => setNacionalidad('V')}>
            <Text style={[styles.textoOpcion, nacionalidad === 'V' && styles.textoActivo]}>V</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnNacionalidad, nacionalidad === 'E' && styles.btnActivo]} onPress={() => setNacionalidad('E')}>
            <Text style={[styles.textoOpcion, nacionalidad === 'E' && styles.textoActivo]}>E</Text>
          </TouchableOpacity>
          <TextInput 
            style={[styles.input, { flex: 1, marginBottom: 0 }]} 
            placeholder="Cédula" 
            keyboardType="numeric" 
            value={cedula} 
            onChangeText={setCedula} 
          />
        </View>

        <Text style={styles.label}>Fecha de Nacimiento *</Text>
        <TouchableOpacity 
          style={styles.input} 
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={{ color: fechaNacimiento ? '#000' : '#888', fontSize: 15 }}>
            {fechaNacimiento ? fechaNacimiento : "Toca para seleccionar fecha"}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={dateObj}
            mode="date"
            display="default"
            maximumDate={new Date()} 
            onChange={onChangeDate}
          />
        )}

        {fechaNacimiento ? (
          <Text style={styles.edadTexto}>
            Edad calculada: <Text style={{fontWeight: 'bold'}}>{calcularEdad(fechaNacimiento)} años</Text>
          </Text>
        ) : null}

        <Text style={[styles.label, {marginTop: 10}]}>Género *</Text>
        <View style={styles.rowContainer}>
          <TouchableOpacity style={[styles.btnOpcion, genero === 'M' && styles.btnActivo]} onPress={() => setGenero('M')}>
            <Text style={[styles.textoOpcion, genero === 'M' && styles.textoActivo]}>Masculino</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnOpcion, genero === 'F' && styles.btnActivo]} onPress={() => setGenero('F')}>
            <Text style={[styles.textoOpcion, genero === 'F' && styles.textoActivo]}>Femenino</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>4. Datos de Contacto</Text>

        <Text style={styles.label}>Teléfono</Text>
        <TextInput style={styles.input} placeholder="Ej: 0414-1234567" keyboardType="phone-pad" value={telefono} onChangeText={setTelefono} />

        <Text style={styles.label}>Estado o Provincia</Text>
        <TextInput style={styles.input} placeholder="Ej: Táchira" value={estadoResidencia} onChangeText={setEstadoResidencia} />

        <Text style={styles.label}>Ciudad</Text>
        <TextInput style={styles.input} placeholder="Ej: San Cristóbal" value={ciudad} onChangeText={setCiudad} />

        <Text style={styles.label}>Dirección Detallada</Text>
        <TextInput 
          style={[styles.input, styles.textArea]} 
          placeholder="Calle, Av, Número de casa..." 
          multiline={true} 
          numberOfLines={3}
          value={direccion} 
          onChangeText={setDireccion} 
        />

        <TouchableOpacity 
          style={[styles.submitBtn, cargando && styles.submitBtnDisabled]} 
          onPress={registrarPersona}
          disabled={cargando}
        >
          {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnTexto}>Registrar Persona</Text>}
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// --- ESTILOS ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContainer: { padding: 20, paddingBottom: 50 },
  titulo: { fontSize: 26, fontWeight: 'bold', color: '#333', marginBottom: 20, textAlign: 'center', marginTop: 30 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#007bff', marginTop: 10, marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#ddd', paddingBottom: 5 },
  label: { fontSize: 14, color: '#555', marginBottom: 5, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8, marginBottom: 15, justifyContent: 'center' },
  edadTexto: { color: '#28a745', fontSize: 14, marginBottom: 15, marginTop: -10, paddingLeft: 5 },
  textArea: { height: 80, textAlignVertical: 'top' },
  rowContainer: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  inputRow: { flexDirection: 'row', gap: 10, marginBottom: 15, alignItems: 'center' },
  btnOpcion: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#007bff', borderRadius: 8, alignItems: 'center', backgroundColor: '#fff' },
  btnOpcionPequeño: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#007bff', borderRadius: 8, alignItems: 'center', backgroundColor: '#fff' },
  btnNacionalidad: { padding: 12, borderWidth: 1, borderColor: '#007bff', borderRadius: 8, alignItems: 'center', backgroundColor: '#fff', width: 50 },
  btnActivo: { backgroundColor: '#007bff' },
  textoOpcion: { color: '#007bff', fontWeight: 'bold' },
  textoActivo: { color: '#fff' },
  subSeccion: { backgroundColor: '#e9ecef', padding: 15, borderRadius: 8, marginBottom: 15 },
  fotoContainer: { alignItems: 'center', marginBottom: 20 },
  imagenPlaceholder: { width: 120, height: 120, backgroundColor: '#e1e1e1', borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  imagenPreview: { width: 120, height: 120, borderRadius: 60, marginBottom: 10 },
  fotoBtn: { backgroundColor: '#6c757d', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20 },
  fotoBtnTexto: { color: '#fff', fontWeight: '600' },
  submitBtn: { backgroundColor: '#28a745', padding: 18, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  submitBtnDisabled: { backgroundColor: '#8cd99d' },
  submitBtnTexto: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  imagenPreviewContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 10,
    overflow: 'hidden', 
    borderWidth: 1,
    borderColor: '#ddd',
  },
  procesandoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  procesandoTexto: {
    fontSize: 10,
    color: '#007bff',
    fontWeight: 'bold',
    marginTop: 5,
  },
  selectorColorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    gap: 10,
  },
  btnColor: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#ccc',
  },
  btnColorActivo: {
    borderColor: '#28a745',
    borderWidth: 3,
  },
});