import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import pool from './config/database';

import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import placeRoutes from './routes/places';
import commentRoutes from './routes/comments';
import badgeRoutes from './routes/badges';
import flagRoutes from './routes/flags';
import recommendationRoutes from './routes/recommendations';
import { errorHandler } from './middleware/auth';
import aiRoutes from './routes/ai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: (origin, callback) => callback(null, true),
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos subidos (fotos y audios de lugares) con cabeceras CORS
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  next();
}, express.static(path.join(process.cwd(), 'uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'API de TravelPlace funcionando' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/places', placeRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/badges', badgeRoutes);
app.use('/api/flags', flagRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/ai', aiRoutes);

// Error handler
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Verificar conexión a BD e iniciar servidor
pool.getConnection()
  .then(connection => {
    connection.release();
    console.log('✅ Conexión a la base de datos establecida');
    app.listen(PORT, () => {
      console.log(`🚀 Servidor escuchando en puerto ${PORT}`);
      console.log(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 CORS habilitado para: ${process.env.CORS_ORIGIN || 'http://localhost:4200'}`);
    });
  })
  .catch(error => {
    console.error('❌ Error conectando a la base de datos:', error.message);
    process.exit(1);
  });

export default app;
