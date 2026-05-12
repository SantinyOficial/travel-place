import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';
let authToken = '';
let testUserId = 0;
let testPlaceId = 0;

const api = axios.create({
  baseURL: API_BASE,
  timeout: 5000
});

async function log(message: string, status: 'ok' | 'error' | 'info' = 'info') {
  const icons = { ok: '✅', error: '❌', info: 'ℹ️' };
  console.log(`${icons[status]} ${message}`);
}

async function testEndpoint(method: string, endpoint: string, data?: any, headers?: any): Promise<any> {
  try {
    const config: any = {};
    if (headers) config.headers = headers;
    
    let response;
    switch (method.toUpperCase()) {
      case 'GET':
        response = await api.get(endpoint, config);
        break;
      case 'POST':
        response = await api.post(endpoint, data, config);
        break;
      case 'PUT':
        response = await api.put(endpoint, data, config);
        break;
      case 'DELETE':
        response = await api.delete(endpoint, config);
        break;
      default:
        throw new Error(`Método HTTP no soportado: ${method}`);
    }
    return { success: true, data: response.data };
  } catch (error: any) {
    return { 
      success: false, 
      error: error.response?.data?.error || error.message 
    };
  }
}

async function runTests() {
  console.log('\n🚀 INICIANDO PRUEBAS DE COMUNICACIÓN FRONTEND-BACKEND\n');
  
  // 1. Probar registro
  console.log('📝 PRUEBA 1: Registro de Usuario');
  const registerRes = await testEndpoint('POST', '/auth/register', {
    username: `test_user_${Date.now()}`,
    email: `test${Date.now()}@example.com`,
    password: 'Test1234'
  });
  
  if (registerRes.success) {
    await log(`Registro exitoso - Token recibido`, 'ok');
    authToken = registerRes.data.token;
    testUserId = registerRes.data.user.id;
  } else {
    await log(`Error en registro: ${registerRes.error}`, 'error');
    return;
  }

  // 2. Probar login
  console.log('\n🔐 PRUEBA 2: Login');
  const loginRes = await testEndpoint('POST', '/auth/login', {
    email: registerRes.data.user.email,
    password: 'Test1234'
  });
  
  if (loginRes.success) {
    await log(`Login exitoso - Token recibido`, 'ok');
    authToken = loginRes.data.token;
  } else {
    await log(`Error en login: ${loginRes.error}`, 'error');
    return;
  }

  // 3. Obtener perfil
  console.log('\n👤 PRUEBA 3: Obtener Perfil');
  const profileRes = await testEndpoint('GET', '/users/profile', undefined, {
    Authorization: `Bearer ${authToken}`
  });
  
  if (profileRes.success) {
    await log(`Perfil obtenido - Usuario: ${profileRes.data.user.username}`, 'ok');
  } else {
    await log(`Error obteniendo perfil: ${profileRes.error}`, 'error');
  }

  // 4. Actualizar perfil
  console.log('\n✏️ PRUEBA 4: Actualizar Perfil');
  const updateProfileRes = await testEndpoint('PUT', '/users/profile', 
    { username: `updated_${Date.now()}`, bio: 'Viajero de prueba' },
    { Authorization: `Bearer ${authToken}` }
  );
  
  if (updateProfileRes.success) {
    await log(`Perfil actualizado`, 'ok');
  } else {
    await log(`Error actualizando perfil: ${updateProfileRes.error}`, 'error');
  }

  // 5. Crear lugar
  console.log('\n🗺️ PRUEBA 5: Crear Lugar');
  const createPlaceRes = await testEndpoint('POST', '/places',
    {
      name: 'Lugar de Prueba',
      description: 'Un lugar para probar la API',
      latitude: 19.4326,
      longitude: -99.1332,
      rating: 5,
      visitDate: new Date()
    },
    { Authorization: `Bearer ${authToken}` }
  );
  
  if (createPlaceRes.success) {
    await log(`Lugar creado: ${createPlaceRes.data.place.id}`, 'ok');
    testPlaceId = createPlaceRes.data.place.id;
  } else {
    await log(`Error creando lugar: ${createPlaceRes.error}`, 'error');
  }

  // 6. Obtener todos los lugares
  console.log('\n📋 PRUEBA 6: Obtener Todos los Lugares (Paginación)');
  const placesRes = await testEndpoint('GET', '/places?limit=10&offset=0');
  
  if (placesRes.success) {
    await log(`Lugares obtenidos: ${placesRes.data.places?.length || 0} lugares`, 'ok');
  } else {
    await log(`Error obteniendo lugares: ${placesRes.error}`, 'error');
  }

  // 7. Obtener lugar específico
  console.log('\n🔍 PRUEBA 7: Obtener Lugar Específico');
  const placeRes = await testEndpoint('GET', `/places/${testPlaceId}`);
  
  if (placeRes.success) {
    await log(`Lugar obtenido: ${placeRes.data.place.name}`, 'ok');
  } else {
    await log(`Error obteniendo lugar: ${placeRes.error}`, 'error');
  }

  // 8. Obtener lugares del usuario
  console.log('\n👤 PRUEBA 8: Obtener Lugares del Usuario');
  const userPlacesRes = await testEndpoint('GET', `/places/user/${testUserId}`);
  
  if (userPlacesRes.success) {
    await log(`Lugares del usuario: ${userPlacesRes.data.places?.length || 0}`, 'ok');
  } else {
    await log(`Error obteniendo lugares del usuario: ${userPlacesRes.error}`, 'error');
  }

  // 9. Buscar lugares cercanos
  console.log('\n🌍 PRUEBA 9: Buscar Lugares Cercanos');
  const nearbyRes = await testEndpoint('GET', `/places/nearby/search?latitude=19.4326&longitude=-99.1332&radius=100`);
  
  if (nearbyRes.success) {
    await log(`Lugares cercanos encontrados: ${nearbyRes.data.places?.length || 0}`, 'ok');
  } else {
    await log(`Error buscando lugares cercanos: ${nearbyRes.error}`, 'error');
  }

  // 10. Crear comentario
  console.log('\n💬 PRUEBA 10: Crear Comentario');
  const commentRes = await testEndpoint('POST', '/comments',
    {
      placeId: testPlaceId,
      content: 'Este lugar es increíble'
    },
    { Authorization: `Bearer ${authToken}` }
  );
  
  if (commentRes.success) {
    await log(`Comentario creado`, 'ok');
  } else {
    await log(`Error creando comentario: ${commentRes.error}`, 'error');
  }

  // 11. Obtener comentarios
  console.log('\n📝 PRUEBA 11: Obtener Comentarios');
  const commentsRes = await testEndpoint('GET', `/comments/${testPlaceId}`);
  
  if (commentsRes.success) {
    await log(`Comentarios obtenidos: ${commentsRes.data.comments?.length || 0}`, 'ok');
  } else {
    await log(`Error obteniendo comentarios: ${commentsRes.error}`, 'error');
  }

  // 12. Crear badge
  console.log('\n🏆 PRUEBA 12: Crear Badge');
  const badgeRes = await testEndpoint('POST', '/badges',
    {
      placeId: testPlaceId,
      badgeType: 'visited'
    },
    { Authorization: `Bearer ${authToken}` }
  );
  
  if (badgeRes.success) {
    await log(`Badge creado`, 'ok');
  } else {
    await log(`Error creando badge: ${badgeRes.error}`, 'error');
  }

  // 13. Obtener badges del usuario
  console.log('\n🎖️ PRUEBA 13: Obtener Badges del Usuario');
  const userBadgesRes = await testEndpoint('GET', `/badges/user/${testUserId}`);
  
  if (userBadgesRes.success) {
    await log(`Badges del usuario: ${userBadgesRes.data.badges?.length || 0}`, 'ok');
  } else {
    await log(`Error obteniendo badges: ${userBadgesRes.error}`, 'error');
  }

  // 14. Actualizar lugar
  console.log('\n✏️ PRUEBA 14: Actualizar Lugar');
  const updatePlaceRes = await testEndpoint('PUT', `/places/${testPlaceId}`,
    {
      name: 'Lugar Actualizado',
      description: 'Descripción actualizada'
    },
    { Authorization: `Bearer ${authToken}` }
  );
  
  if (updatePlaceRes.success) {
    await log(`Lugar actualizado`, 'ok');
  } else {
    await log(`Error actualizando lugar: ${updatePlaceRes.error}`, 'error');
  }

  console.log('\n✨ PRUEBAS COMPLETADAS\n');
}

runTests().catch(error => {
  console.error('Error ejecutando pruebas:', error);
  process.exit(1);
});
