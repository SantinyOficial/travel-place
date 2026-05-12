import pool from '../config/database';
import { UserModel } from '../models/User';
import { PlaceModel } from '../models/Place';
import { CommentModel } from '../models/Comment';
import { BadgeModel } from '../models/Badge';
import { FlagModel } from '../models/Flag';
import { RecommendationModel } from '../models/Recommendation';

const seedDatabase = async () => {
  try {
    console.log('🌱 Iniciando seed de datos...');

    // Crear usuarios de ejemplo
    const user1 = await UserModel.create('juan_explorer', 'juan@example.com', 'password123');
    const user2 = await UserModel.create('maria_traveler', 'maria@example.com', 'password123');
    const user3 = await UserModel.create('carlos_adventurer', 'carlos@example.com', 'password123');

    console.log('✅ Usuarios creados');

    // Crear lugares de ejemplo
    const places = [
      {
        userId: user1.id,
        name: 'Machu Picchu',
        description: 'La ciudad perdida de los Incas. Ubicada en las montañas de Perú, es un sitio arqueológico fascinante.',
        latitude: -13.1631,
        longitude: -72.5450,
        rating: 5,
        visitDate: new Date('2024-01-15'),
        imageUrl: 'https://images.unsplash.com/photo-1587595431973-160beaf393d7?w=400',
      },
      {
        userId: user1.id,
        name: 'Statue of Liberty',
        description: 'Icónico monumento en Nueva York que representa la libertad.',
        latitude: 40.6892,
        longitude: -74.0445,
        rating: 4,
        visitDate: new Date('2024-02-20'),
        imageUrl: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=400',
      },
      {
        userId: user2.id,
        name: 'La Torre Eiffel',
        description: 'La estructura de hierro más icónica de París. Vistas espectaculares desde la cima.',
        latitude: 48.8584,
        longitude: 2.2945,
        rating: 5,
        visitDate: new Date('2024-03-10'),
        imageUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400',
      },
      {
        userId: user2.id,
        name: 'Gran Muralla China',
        description: 'Una de las maravillas del mundo antiguo. Caminata increíble a través de la historia.',
        latitude: 40.4319,
        longitude: 116.5704,
        rating: 5,
        visitDate: new Date('2024-04-05'),
        imageUrl: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=400',
      },
      {
        userId: user3.id,
        name: 'Coliseo Romano',
        description: 'Anfiteatro histórico en Roma. Testigo de la gloria del imperio romano.',
        latitude: 41.8902,
        longitude: 12.4924,
        rating: 4,
        visitDate: new Date('2024-05-12'),
        imageUrl: 'https://images.unsplash.com/photo-1552832860-cfbc67f89628?w=400',
      },
      {
        userId: user3.id,
        name: 'Taj Mahal',
        description: 'Mausoleo de mármol blanco en India. Símbolo del amor eterno.',
        latitude: 27.1751,
        longitude: 78.0421,
        rating: 5,
        visitDate: new Date('2024-06-18'),
        imageUrl: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400',
      },
    ];

    const createdPlaces = [];
    for (const place of places) {
      const created = await PlaceModel.create(
        place.userId,
        place.name,
        place.description,
        place.latitude,
        place.longitude,
        place.rating,
        place.visitDate,
        place.imageUrl
      );
      createdPlaces.push(created);
    }

    console.log('✅ Lugares creados');

    // Crear comentarios
    const comments = [
      {
        placeId: createdPlaces[0].id,
        userId: user2.id,
        content: '¡Increíble! Las vistas son espectaculares. Definitivamente uno de mis lugares favoritos.',
      },
      {
        placeId: createdPlaces[0].id,
        userId: user3.id,
        content: 'La caminata fue desafiante pero totalmente valió la pena. Recomendado 100%',
      },
    ];

    for (const comment of comments) {
      await CommentModel.create(comment.placeId, comment.userId, comment.content);
    }

    console.log('✅ Comentarios creados');

    // Crear badges
    const badges = [
      { placeId: createdPlaces[0].id, userId: user1.id, badgeType: '🏔️ Alpinista' },
      { placeId: createdPlaces[2].id, userId: user2.id, badgeType: '🗼 Arquitectura' },
      { placeId: createdPlaces[4].id, userId: user3.id, badgeType: '🏛️ Historia' },
    ];

    for (const badge of badges) {
      await BadgeModel.create(badge.placeId, badge.userId, badge.badgeType);
    }

    console.log('✅ Badges creadas');

    // Crear flags
    const flags = [
      { placeId: createdPlaces[0].id, userId: user1.id, flagColor: 'red' },
      { placeId: createdPlaces[2].id, userId: user2.id, flagColor: 'blue' },
    ];

    for (const flag of flags) {
      await FlagModel.create(flag.placeId, flag.userId, flag.flagColor);
    }

    console.log('✅ Banderines creadas');

    // Crear recomendaciones
    const recommendations = [
      {
        placeId: createdPlaces[0].id,
        userId: user2.id,
        recommendationText: 'Llega temprano para evitar multitudes. Trae mucha agua y protector solar.',
      },
      {
        placeId: createdPlaces[2].id,
        userId: user1.id,
        recommendationText: 'Visita de noche para ver el espectáculo de luces. Mágico y romántico.',
      },
    ];

    for (const rec of recommendations) {
      await RecommendationModel.create(rec.placeId, rec.userId, rec.recommendationText);
    }

    console.log('✅ Recomendaciones creadas');
    console.log('🎉 Seed completado exitosamente!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en seed:', error);
    process.exit(1);
  }
};

seedDatabase();
