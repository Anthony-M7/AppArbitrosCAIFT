import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  Image, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform 
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function DetallePersona() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  
  // --- ESTADOS DE CARGA ---
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  // --- ESTADOS DEL FORMULARIO ---
  const [rol, setRol] = useState<'JUG' | 'ARB'>('JUG');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [nacionalidad, setNacionalidad] = useState<'V' | 'E'>('V');
  const [cedula, setCedula] = useState('');
  const [genero, setGenero] = useState<'M' | 'F'>('M');
  const [categoriaArbitro, setCategoriaArbitro] = useState<'A' | 'B' | 'C' | 'D' | ''>('');
  const [telefono, setTelefono] = useState('');
  const [estadoResidencia, setEstadoResidencia] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [direccion, setDireccion] = useState('');

  // --- ESTADOS DE IMAGEN Y FONDO ---
  const [imagen, setImagen] = useState<string | null>(null);
  const [colorFondo, setColorFondo] = useState<'white' | '#007bff'>('white');
  const [procesandoFondo, setProcesandoFondo] = useState(false);

  // --- ESTADOS DEL CALENDARIO ---
  const [fechaNacimiento, setFechaNacimiento] = useState(''); 
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateObj, setDateObj] = useState<Date>(new Date());

  // 1. CARGAR DATOS AL INICIAR
  useEffect(() => {
    const cargarPersona = async () => {
      try {
        const response = await fetch(`http://192.168.0.192:8000/api/personas/${id}/`);
        const data = await response.json();
        
        // Llenar estados
        setNombres(data.nombres || '');
        setApellidos(data.apellidos || '');
        setRol(data.rol || 'JUG');
        setNacionalidad(data.nacionalidad || 'V');
        setCedula(data.cedula || '');
        setGenero(data.genero || 'M');
        setCategoriaArbitro(data.categoria_arbitro || '');
        setTelefono(data.telefono || '');
        setEstadoResidencia(data.estado_residencia || '');
        setCiudad(data.ciudad || '');
        setDireccion(data.direccion || '');
        setImagen(data.imagen || null);
        setFechaNacimiento(data.fecha_nacimiento || '');

        // Si hay fecha previa, inicializar el calendario en esa fecha
        if (data.fecha_nacimiento) {
            // Reemplazar guiones por barras soluciona problemas de zona horaria en JS
            setDateObj(new Date(data.fecha_nacimiento.replace(/-/g, '\/'))); 
        }
      } catch (error) {
        Alert.alert("Error", "No se pudo cargar la información del servidor.");
      } finally {
        setCargando(false);
      }
    };
    cargarPersona();
  }, [id]);

  // --- LÓGICA DE CALENDARIO Y EDAD ---
  const onChangeDate = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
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
    const cumpleanos = new Date(fecha.replace(/-/g, '\/'));
    let edad = hoy.getFullYear() - cumpleanos.getFullYear();
    const m = hoy.getMonth() - cumpleanos.getMonth();
    if (m < 0 || (m === 0 && hoy.getDate() < cumpleanos.getDate())) edad--;
    return edad;
  };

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
          const fileUri = FileSystem.cacheDirectory + `foto_recortada_${Date.now()}.png`;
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

  // --- 2. ABRIR CÁMARA ---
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

  // --- 3. ABRIR GALERÍA ---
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

  // --- 4. MENÚ DE OPCIONES ---
  const mostrarOpcionesImagen = () => {
    Alert.alert(
      "Fotografía",
      "Elige una opción para la foto de perfil",
      [
        { text: "Cámara", onPress: tomarFoto },
        { text: "Galería de Fotos", onPress: elegirDeGaleria },
        { text: "Cancelar", style: "cancel" }
      ]
    );
  };
  // --- 2. FUNCIÓN PARA ACTUALIZAR (PATCH) ---
  const actualizarPersona = async () => {
    if (!nombres || !apellidos || !fechaNacimiento) {
      Alert.alert('Error', 'Nombres, apellidos y fecha de nacimiento son obligatorios.');
      return;
    }

    setGuardando(true);
    const formData = new FormData();
    formData.append('rol', rol);
    formData.append('nombres', nombres);
    formData.append('apellidos', apellidos);
    formData.append('nacionalidad', nacionalidad);
    formData.append('fecha_nacimiento', fechaNacimiento);
    formData.append('genero', genero);
    
    // Opcionales
    formData.append('telefono', telefono);
    formData.append('estado_residencia', estadoResidencia);
    formData.append('ciudad', ciudad);
    formData.append('direccion', direccion);
    
    if (rol === 'ARB' && categoriaArbitro) {
      formData.append('categoria_arbitro', categoriaArbitro);
    } else {
      formData.append('categoria_arbitro', ''); // Limpiar si lo cambiaron a jugador
    }

    // ¡CRÍTICO! Solo enviamos la imagen si es NUEVA (Empieza por file://)
    // Si empieza por http:// es la foto vieja de Django y NO debemos enviarla.
    if (imagen && imagen.startsWith('file://')) {
      const filename = imagen.split('/').pop() || `perfil_upd_${cedula}.png`;
      formData.append('imagen', { uri: imagen, name: filename, type: 'image/png' } as any);
    }

    try {
      const response = await fetch(`http://192.168.0.192:8000/api/personas/${id}/`, {
        method: 'PATCH',
        body: formData,
      });

      if (response.ok) {
        Alert.alert("¡Éxito!", "Datos actualizados correctamente en el servidor.");
        router.back(); 
      } else {
        const errorData = await response.json();
        Alert.alert('Django rechazó los datos:', JSON.stringify(errorData));
      }
    } catch (error) {
      Alert.alert("Error de Conexión", "No se pudo actualizar");
    } finally {
      setGuardando(false);
    }
  };

  // --- 3. FUNCIÓN PARA ELIMINAR (DELETE) ---
  const eliminarPersona = () => {
    Alert.alert(
      "Confirmación Peligrosa", 
      "¿Estás seguro de eliminar este registro y su historial?",
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Sí, Eliminar", 
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(`http://192.168.0.192:8000/api/personas/${id}/`, {
                method: 'DELETE'
              });
              if (response.ok) {
                Alert.alert("Eliminado", "El registro ha sido borrado.");
                router.replace('/personas' as any);
              }
            } catch (error) {
              Alert.alert("Error", "No se pudo comunicar con el servidor.");
            }
          }
        }
      ]
    );
  };

  if (cargando) return <ActivityIndicator size="large" color="#007bff" style={{flex:1, justifyContent: 'center'}} />;

  // --- INTERFAZ DE USUARIO ---
  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        
        <Text style={styles.titulo}>Expediente CAIFT</Text>
        
        {/* --- FOTOGRAFÍA --- */}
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
            <View style={styles.imagenPlaceholder}><Text style={{color: '#888'}}>Sin Foto</Text></View>
          )}

          <TouchableOpacity style={styles.fotoBtn} onPress={mostrarOpcionesImagen}>
            <Text style={styles.fotoBtnTexto}>
              {imagen ? "Actualizar Foto" : "Seleccionar Fotografía"}
            </Text>
          </TouchableOpacity>

          {/* Selector de Fondo */}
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
          <Text style={styles.subtitulo}>ID de Base de Datos: {id}</Text>
        </View>

        {/* --- ROL --- */}
        <Text style={styles.sectionTitle}>Rol del Personal</Text>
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
            <Text style={styles.label}>Categoría del Árbitro</Text>
            <View style={styles.rowContainer}>
              {['A', 'B', 'C', 'D'].map((cat) => (
                <TouchableOpacity 
                  key={cat} style={[styles.btnOpcionPequeño, categoriaArbitro === cat && styles.btnActivo]} 
                  onPress={() => setCategoriaArbitro(cat as any)}
                >
                  <Text style={[styles.textoOpcion, categoriaArbitro === cat && styles.textoActivo]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* --- DATOS PERSONALES --- */}
        <Text style={styles.sectionTitle}>Datos Personales</Text>
        
        <Text style={styles.label}>Cédula (Clave Primaria - No Editable)</Text>
        <View style={styles.inputRow}>
           <View style={[styles.btnNacionalidad, {backgroundColor: '#e9ecef'}]}>
              <Text style={{fontWeight: 'bold', color: '#555'}}>{nacionalidad}</Text>
           </View>
          <TextInput style={[styles.input, {flex: 1, marginBottom: 0, backgroundColor: '#e9ecef', color: '#555'}]} value={cedula} editable={false} />
        </View>

        <Text style={styles.label}>Nombres</Text>
        <TextInput style={styles.input} value={nombres} onChangeText={setNombres} />

        <Text style={styles.label}>Apellidos</Text>
        <TextInput style={styles.input} value={apellidos} onChangeText={setApellidos} />

        {/* FECHA Y EDAD */}
        <Text style={styles.label}>Fecha de Nacimiento</Text>
        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={{ color: fechaNacimiento ? '#000' : '#888', fontSize: 15 }}>
            {fechaNacimiento ? fechaNacimiento : "Toca para modificar fecha"}
          </Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker value={dateObj} mode="date" display="default" maximumDate={new Date()} onChange={onChangeDate} />
        )}
        {fechaNacimiento ? (
          <Text style={styles.edadTexto}>Edad actual: <Text style={{fontWeight: 'bold'}}>{calcularEdad(fechaNacimiento)} años</Text></Text>
        ) : null}

        <Text style={[styles.label, {marginTop: 10}]}>Género</Text>
        <View style={styles.rowContainer}>
          <TouchableOpacity style={[styles.btnOpcion, genero === 'M' && styles.btnActivo]} onPress={() => setGenero('M')}>
            <Text style={[styles.textoOpcion, genero === 'M' && styles.textoActivo]}>Masculino</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnOpcion, genero === 'F' && styles.btnActivo]} onPress={() => setGenero('F')}>
            <Text style={[styles.textoOpcion, genero === 'F' && styles.textoActivo]}>Femenino</Text>
          </TouchableOpacity>
        </View>

        {/* --- DATOS DE CONTACTO --- */}
        <Text style={styles.sectionTitle}>Información de Contacto</Text>

        <Text style={styles.label}>Teléfono</Text>
        <TextInput style={styles.input} keyboardType="phone-pad" value={telefono} onChangeText={setTelefono} />

        <Text style={styles.label}>Estado / Provincia</Text>
        <TextInput style={styles.input} value={estadoResidencia} onChangeText={setEstadoResidencia} />

        <Text style={styles.label}>Ciudad</Text>
        <TextInput style={styles.input} value={ciudad} onChangeText={setCiudad} />

        <Text style={styles.label}>Dirección Detallada</Text>
        <TextInput style={[styles.input, styles.textArea]} multiline={true} numberOfLines={3} value={direccion} onChangeText={setDireccion} />

        {/* --- BOTONES DE ACCIÓN --- */}
        <TouchableOpacity 
            style={[styles.submitBtn, guardando && styles.submitBtnDisabled]} 
            onPress={actualizarPersona} disabled={guardando}
        >
          {guardando ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnTexto}>Guardar Cambios</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteBtn} onPress={eliminarPersona}>
          <Text style={styles.deleteBtnTexto}>Eliminar Definitivamente</Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// --- ESTILOS ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContainer: { padding: 20, paddingBottom: 50 },
  titulo: { fontSize: 26, fontWeight: 'bold', color: '#333', marginBottom: 20, textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#007bff', marginTop: 10, marginBottom: 15, borderBottomWidth: 1, borderBottomColor: '#ddd', paddingBottom: 5 },
  label: { fontSize: 14, color: '#555', marginBottom: 5, fontWeight: '600' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', padding: 12, borderRadius: 8, marginBottom: 15, justifyContent: 'center' },
  edadTexto: { color: '#28a745', fontSize: 14, marginBottom: 15, marginTop: -10, paddingLeft: 5 },
  textArea: { height: 80, textAlignVertical: 'top' },
  rowContainer: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  inputRow: { flexDirection: 'row', gap: 10, marginBottom: 15, alignItems: 'center' },
  btnOpcion: { flex: 1, padding: 12, borderWidth: 1, borderColor: '#007bff', borderRadius: 8, alignItems: 'center', backgroundColor: '#fff' },
  btnOpcionPequeño: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#007bff', borderRadius: 8, alignItems: 'center', backgroundColor: '#fff' },
  btnNacionalidad: { padding: 12, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, alignItems: 'center', width: 50 },
  btnActivo: { backgroundColor: '#007bff' },
  textoOpcion: { color: '#007bff', fontWeight: 'bold' },
  textoActivo: { color: '#fff' },
  subSeccion: { backgroundColor: '#e9ecef', padding: 15, borderRadius: 8, marginBottom: 15 },
  
  fotoContainer: { alignItems: 'center', marginBottom: 20 },
  imagenPlaceholder: { width: 120, height: 120, backgroundColor: '#e1e1e1', borderRadius: 60, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  imagenPreview: { width: 120, height: 120, borderRadius: 60, marginBottom: 10 },
  imagenPreviewContainer: { width: 120, height: 120, borderRadius: 60, marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#ddd' },
  fotoBtn: { backgroundColor: '#6c757d', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, marginTop: 5 },
  fotoBtnTexto: { color: '#fff', fontWeight: '600' },
  subtitulo: { fontSize: 13, color: '#888', marginTop: 15, fontStyle: 'italic' },
  procesandoOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255, 255, 255, 0.7)', justifyContent: 'center', alignItems: 'center' },
  procesandoTexto: { fontSize: 10, color: '#007bff', fontWeight: 'bold', marginTop: 5 },
  selectorColorContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 15, gap: 10 },
  btnColor: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#ccc' },
  btnColorActivo: { borderColor: '#28a745', borderWidth: 3 },
  
  submitBtn: { backgroundColor: '#28a745', padding: 18, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  submitBtnDisabled: { backgroundColor: '#8cd99d' },
  submitBtnTexto: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  deleteBtn: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#dc3545', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 15 },
  deleteBtnTexto: { color: '#dc3545', fontSize: 16, fontWeight: 'bold' },
});