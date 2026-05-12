import { Injectable } from '@angular/core';
import axios, { AxiosInstance } from 'axios';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private api: AxiosInstance;
  private apiUrl = `http://${window.location.hostname}:3001/api`;

  constructor() {
    this.api = axios.create({
      baseURL: this.apiUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  setAuthToken(token: string) {
    this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  removeAuthToken() {
    delete this.api.defaults.headers.common['Authorization'];
  }

  // Auth endpoints
  register(username: string, email: string, password: string) {
    return this.api.post('/auth/register', { username, email, password });
  }

  login(email: string, password: string) {
    return this.api.post('/auth/login', { email, password });
  }

  getProfile() {
    return this.api.get('/users/profile');
  }

  updateProfile(username?: string, avatarUrl?: string, bio?: string) {
    return this.api.put('/users/profile', { username, avatarUrl, bio });
  }

  // Places endpoints
  createPlace(
    name: string,
    description: string,
    latitude: number,
    longitude: number,
    rating: number,
    visitDate?: Date,
    imageUrl?: string,
    photoBlob?: Blob,
    audioBlob?: Blob
  ) {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('latitude', String(latitude));
    formData.append('longitude', String(longitude));
    formData.append('rating', String(rating));
    if (visitDate) formData.append('visitDate', visitDate.toISOString());
    if (imageUrl) formData.append('imageUrl', imageUrl);
    if (photoBlob) formData.append('photo', photoBlob, 'photo.jpg');
    if (audioBlob) formData.append('audio', audioBlob, 'audio.webm');

    // Eliminar Content-Type para esta petición usando null (axios 1.x)
    // El navegador establece automáticamente multipart/form-data con el boundary correcto
    return this.api.post('/places', formData, {
      headers: { 'Content-Type': null as any }
    });
  }

  getPlace(id: number) {
    return this.api.get(`/places/${id}`);
  }

  getUserPlaces(userId: number) {
    return this.api.get(`/places/user/${userId}`);
  }

  getAllPlaces(page: number = 1, limit: number = 50) {
    const offset = (page - 1) * limit;
    return this.api.get('/places', { params: { limit, offset } });
  }

  getNearbyPlaces(latitude: number, longitude: number, radiusKm: number = 50) {
    return this.api.get('/places/nearby/search', { params: { latitude, longitude, radius: radiusKm } });
  }

  updatePlace(id: number, updates: any) {
    return this.api.put(`/places/${id}`, updates);
  }

  deletePlace(id: number) {
    return this.api.delete(`/places/${id}`);
  }

  // Comments endpoints
  createComment(placeId: number, content: string) {
    return this.api.post('/comments', { placeId, content });
  }

  getPlaceComments(placeId: number) {
    return this.api.get(`/comments/${placeId}`);
  }

  deleteComment(commentId: number) {
    return this.api.delete(`/comments/${commentId}`);
  }

  // Badges endpoints
  createBadge(placeId: number, badgeType: string) {
    return this.api.post('/badges', { placeId, badgeType });
  }

  getPlaceBadges(placeId: number) {
    return this.api.get(`/badges/place/${placeId}`);
  }

  getUserBadges(userId: number) {
    return this.api.get(`/badges/user/${userId}`);
  }

  deleteBadge(badgeId: number) {
    return this.api.delete(`/badges/${badgeId}`);
  }

  // Flags endpoints
  createFlag(placeId: number, flagColor: string) {
    return this.api.post('/flags', { placeId, flagColor });
  }

  getPlaceFlags(placeId: number) {
    return this.api.get(`/flags/${placeId}`);
  }

  deleteFlag(flagId: number) {
    return this.api.delete(`/flags/${flagId}`);
  }

  // Recommendations endpoints
  createRecommendation(placeId: number, recommendationText: string) {
    return this.api.post('/recommendations', { placeId, recommendationText });
  }

  getPlaceRecommendations(placeId: number) {
    return this.api.get(`/recommendations/${placeId}`);
  }

  deleteRecommendation(recommendationId: number) {
    return this.api.delete(`/recommendations/${recommendationId}`);
  }

  // AI endpoints
  askAI(message: string, places: any[], userLat?: number, userLng?: number, clientTime?: string) {
    return this.api.post('/ai/chat', { message, places, userLat, userLng, clientTime });
  }
}
