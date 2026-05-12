# TravelPlace - Red Social de Viajeros

Aplicación web full-stack para compartir y descubrir lugares alrededor del mundo.

**Stack:** Angular 19 + Node.js/Express + MySQL 8 + TypeScript

---

## Requisitos Previos

| Herramienta | Versión mínima | Verificar |
|-------------|----------------|-----------|
| Node.js | 20.x | `node --version` |
| npm | 10.x | `npm --version` |
| MySQL Server | 8.0 | `mysql --version` |
| Angular CLI | 19.x | `ng version` |

### Instalar Angular CLI (si no está instalado)

```bash
npm install -g @angular/cli
```

---

## Instalación y Configuración Local

### 1. Clonar / Descomprimir el proyecto

```bash
# Si es desde Git
git clone <url-del-repositorio>
cd progra-3

# Si es desde el .zip
# Descomprimir y entrar a la carpeta progra-3/
```

### 2. Configurar MySQL

**a) Crear la base de datos:**

```bash
mysql -u root -p
```

```sql
CREATE DATABASE IF NOT EXISTS travelplace_db;
EXIT;
```

**b) Ejecutar el schema:**

```bash
mysql -u root -p travelplace_db < backend/database.sql
```

O bien, abrir `backend/database.sql` y ejecutar su contenido en MySQL Workbench / MySQL Shell.

### 3. Configurar variables de entorno del Backend

```bash
cd backend
copy .env.example .env   # Windows
# cp .env.example .env   # Linux/Mac
```

Editar `backend/.env` con tus datos reales:

```env
PORT=3001
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_NAME=travelplace_db
DB_USER=root
DB_PASSWORD=tu_contraseña_mysql_aqui

JWT_SECRET=cambia_esto_por_una_clave_secreta_muy_larga_y_aleatoria
JWT_EXPIRE=24h

CORS_ORIGIN=http://localhost:4200
BASE_URL=http://localhost:3001
```

> **Importante:** Nunca subas el archivo `.env` al repositorio. Solo `.env.example`.

### 4. Instalar dependencias

**Backend:**

```bash
cd backend
npm install
```

**Frontend:**

```bash
cd frontend
npm install
```

### 5. Cargar datos de demostración (opcional)

```bash
cd backend
npm run seed
```

Esto crea 3 usuarios y 6 lugares de ejemplo.

**Credenciales de prueba:**

| Email | Contraseña |
|-------|------------|
| juan@example.com | password123 |
| maria@example.com | password123 |
| carlos@example.com | password123 |

---

## Ejecución en Desarrollo

Abrir **dos terminales**:

**Terminal 1 — Backend:**

```bash
cd backend
npm run dev
```

Disponible en: `http://localhost:3001`

**Terminal 2 — Frontend:**

```bash
cd frontend
npm start
```

Disponible en: `http://localhost:4200`

---

## Comandos Disponibles

### Backend (`cd backend`)

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia en modo desarrollo con ts-node |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Inicia desde `dist/` (requiere build previo) |
| `npm run seed` | Carga datos de demostración en la BD |
| `npm run test:db` | Verifica la conexión a la base de datos |
| `npm run test:api` | Prueba todos los endpoints de la API |

### Frontend (`cd frontend`)

| Comando | Descripción |
|---------|-------------|
| `npm start` | Servidor de desarrollo en puerto 4200 |
| `npm run build` | Build de producción en `dist/` |
| `npm run watch` | Build en modo watch (desarrollo) |
| `npm test` | Ejecuta tests unitarios con Karma |

---

## Build de Producción

**Backend:**

```bash
cd backend
npm run build
npm start
```

**Frontend:**

```bash
cd frontend
npm run build
# Los archivos estáticos quedan en frontend/dist/
```

---

## Puertos Utilizados

| Servicio | Puerto | URL |
|----------|--------|-----|
| Backend API | 3001 | http://localhost:3001 |
| Frontend Angular | 4200 | http://localhost:4200 |
| MySQL | 3306 | localhost:3306 |

---

## Estructura del Proyecto

```
progra-3/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example          # Plantilla de variables de entorno
│   ├── database.sql          # Schema completo de la base de datos
│   ├── package.json
│   ├── tsconfig.json
│   ├── uploads/              # Archivos subidos por usuarios (vacío en repo)
│   └── src/
│       ├── index.ts          # Punto de entrada
│       ├── config/           # Configuración DB y JWT
│       ├── controllers/      # Lógica de negocio
│       ├── middleware/       # Auth y upload
│       ├── models/           # Modelos de datos
│       ├── routes/           # Definición de rutas REST
│       ├── scripts/          # seed, testConnection, testAllEndpoints
│       ├── types/            # Tipos TypeScript personalizados
│       └── utils/            # Validadores y utilidades
└── frontend/
    ├── package.json
    ├── angular.json
    ├── tsconfig.json
    └── src/
        ├── main.ts
        ├── styles.css
        └── app/
            ├── components/   # navbar, place-detail, place-form
            ├── pages/        # explore, login, map, profile
            └── services/     # api.service, auth.service
```

---

## API Endpoints

Base URL: `http://localhost:3001/api`

### Autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/auth/register` | Registro de nuevo usuario |
| POST | `/auth/login` | Inicio de sesión |

### Usuarios

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/users/profile` | Obtener perfil (requiere JWT) |
| PUT | `/users/profile` | Actualizar perfil (requiere JWT) |

### Lugares

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/places` | Listar todos los lugares |
| POST | `/places` | Crear lugar (requiere JWT) |
| GET | `/places/:id` | Obtener lugar por ID |
| PUT | `/places/:id` | Actualizar lugar (requiere JWT) |
| DELETE | `/places/:id` | Eliminar lugar (requiere JWT) |
| GET | `/places/nearby/search` | Buscar por coordenadas y radio |

### Comentarios, Badges, Flags, Recomendaciones

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST/GET/DELETE | `/comments` | CRUD de comentarios |
| POST/GET/DELETE | `/badges` | CRUD de insignias |
| POST/GET/DELETE | `/flags` | CRUD de banderines |
| POST/GET/DELETE | `/recommendations` | CRUD de recomendaciones |

---

## Solución de Errores Comunes

### Error: "Cannot connect to MySQL" / "ER_ACCESS_DENIED_ERROR"

- Verificar que MySQL Server está corriendo en Windows:
  ```bash
  # Buscar en Servicios de Windows: MySQL80
  net start MySQL80
  ```
- Confirmar que `DB_USER`, `DB_PASSWORD` y `DB_NAME` en `.env` son correctos.

### Error: "ENOENT: .env file not found"

- Ejecutar `copy backend\.env.example backend\.env` y completar los valores.

### Error: "CORS policy blocked"

- Verificar que el backend está corriendo en el puerto 3001.
- Confirmar que `CORS_ORIGIN=http://localhost:4200` en `.env`.

### Error: "Puerto 4200 ya está en uso"

```bash
cd frontend
npx ng serve --port 4300
```

Y actualizar `CORS_ORIGIN` en `backend/.env` al nuevo puerto.

### Error: "ng: command not found"

```bash
npm install -g @angular/cli
```

### El mapa no carga

- Verificar conexión a internet (Leaflet carga tiles de OpenStreetMap).
- Abrir la consola del navegador (F12) para ver el error específico.

### Error de TypeScript en el backend al compilar

```bash
cd backend
npx tsc --version   # debe ser 5.x
npm run build 2>&1  # ver errores específicos
```

---

## Tecnologías

**Backend:** Node.js · Express · TypeScript · MySQL2 · JWT · bcryptjs · Multer

**Frontend:** Angular 19 · TypeScript · Leaflet · Angular Material · Axios · RxJS

---

## Seguridad

- Las contraseñas se almacenan con bcryptjs (10 salt rounds).
- Rutas protegidas con JWT Bearer tokens.
- Prepared statements en todas las consultas SQL (previene SQL Injection).
- CORS restringido a la URL del frontend configurada en `.env`.
- Variables sensibles exclusivamente en `.env` (no en el código).

---

## Licencia

MIT - Proyecto universitario.

