import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      {/* 1. Nuestro Menú Principal */}
      <Stack.Screen 
        name="index" 
        options={{ title: 'Menú Principal', headerShown: false }} 
      />
      
      {/* 2. La pantalla de Registro */}
      <Stack.Screen 
        name="registro" 
        options={{ title: 'Nuevo Registro', headerStyle: { backgroundColor: '#28a745' }, headerTintColor: '#fff' }} 
      />
      
      {/* 3. La pantalla de la Lista */}
      <Stack.Screen 
        name="personas/index" 
        options={{ title: 'Directorio CAIFT', headerStyle: { backgroundColor: '#007bff' }, headerTintColor: '#fff' }} 
      />
      
      {/* 4. La pantalla de Detalles/Editar */}
      <Stack.Screen 
        name="personas/[id]" 
        options={{ title: 'Detalles del Personal', headerStyle: { backgroundColor: '#343a40' }, headerTintColor: '#fff' }} 
      />
    </Stack>
  );
}