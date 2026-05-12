import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import mapboxgl from 'mapbox-gl';
import { ApiService } from '../../services/api.service';
import { AuthService, User } from '../../services/auth.service';
import { NavbarComponent } from '../../components/navbar/navbar.component';
import { environment } from '../../../environments/environment';

const MAPBOX_TOKEN = environment.mapboxToken;

interface Place {
  id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  rating: number;
  image_url?: string;
  photo_url?: string;
  audio_url?: string;
  user_id: number;
}

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
  ids?: number[];
}

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './map.component.html',
  styleUrl: './map.component.css'
})
export class MapComponent implements OnInit, OnDestroy {
  private map!: mapboxgl.Map;
  private markerMap: Map<number, mapboxgl.Marker> = new Map();
  places: Place[] = [];
  filteredPlaces: Place[] = [];
  selectedPlace: Place | null = null;
  loading = true;
  searchRating = 0;
  searchText = '';
  currentUser: User | null = null;
  sidebarOpen = true;

  // ===== AI Chat =====
  chatOpen = true;
  chatMessages: ChatMessage[] = [];
  chatInput = '';
  chatLoading = false;
  voiceListening = false;
  userLat: number | null = null;
  userLng: number | null = null;
  private aiHighlightedIds: number[] = [];
  private drawingMarkers: mapboxgl.Marker[] = [];

  // Chips de sugerencias rápidas
  readonly quickSuggestions = [
    { label: '⭐ Mis mejores destinos', prompt: '¿Cuál es mi destino mejor calificado?' },
    { label: '🍽️ Restaurantes cerca', prompt: 'restaurantes cerca de mi ubicación' },
    { label: '📍 Trazar ruta', prompt: 'traza una ruta entre todos mis destinos ordenados por distancia' },
    { label: '🏨 Hoteles cercanos', prompt: 'hoteles cerca de mis destinos' },
    { label: '🗺️ Planea mi tarde', prompt: 'planea una tarde visitando mis destinos más cercanos entre sí' },
  ];

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.detectUserLocation();
    // Mensaje de bienvenida al cargar
    const hora = new Date().toLocaleString('es-CO', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    this.chatMessages = [{
      role: 'ai',
      text: `¡Hola! Soy TravelIA 🦭 Son las ${hora}. Preguntame sobre tus destinos, busca sitios reales en el mapa, o usa los chips de abajo para empezar.`
    }];
    setTimeout(() => {
      this.initMap();
      this.loadPlaces();
    }, 100);
  }

  ngOnDestroy() {
    if (this.map) {
      this.map.remove();
    }
  }

  initMap() {
    mapboxgl.accessToken = MAPBOX_TOKEN;
    this.map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [0, 20],
      zoom: 2
    });
    this.map.addControl(new mapboxgl.NavigationControl(), 'bottom-right');
    this.map.once('load', () => this.initDrawingLayers());
  }

  loadPlaces() {
    this.loading = true;
    this.apiService.getAllPlaces()
      .then(response => {
        this.places = response.data.places || [];
        this.filteredPlaces = this.places;
        this.loading = false;
        if (this.map.isStyleLoaded()) {
          this.addMarkersToMap();
        } else {
          this.map.once('load', () => this.addMarkersToMap());
        }
      })
      .catch(error => {
        console.error('Error cargando lugares:', error);
        this.loading = false;
      });
  }

  private escapeHtml(str: string): string {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  clearMarkers() {
    this.markerMap.forEach(m => m.remove());
    this.markerMap.clear();
  }

  addMarkersToMap() {
    this.clearMarkers();
    this.filteredPlaces.forEach(place => {
      const el = document.createElement('div');
      el.className = 'mapbox-marker';

      const name = this.escapeHtml(place.name);
      const desc = this.escapeHtml(place.description);
      const descShort = desc.length > 80 ? desc.substring(0, 80) + '...' : desc;
      const imgSrc = place.image_url || place.photo_url;

      const popup = new mapboxgl.Popup({ maxWidth: '280px', className: 'tp-popup', offset: 14 })
        .setHTML(`
        <div style="font-family:'Plus Jakarta Sans',sans-serif;min-width:220px;padding:4px 0;">
          ${imgSrc ? `<img src="${this.escapeHtml(imgSrc)}" alt="${name}" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:10px;display:block;">` : ''}
          <div style="font-size:14px;font-weight:700;color:#222;margin-bottom:3px;">${name}</div>
          <div style="font-size:12px;color:#717171;margin-bottom:8px;line-height:1.4;">${descShort}</div>
          <div style="display:flex;align-items:center;gap:4px;margin-bottom:${place.audio_url ? '8px' : '0'};">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="#FF385C"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            <span style="font-size:13px;font-weight:700;color:#222;">${place.rating}</span>
            <span style="font-size:12px;color:#717171;">&nbsp;·&nbsp;${place.rating >= 4.5 ? 'Excelente' : place.rating >= 3.5 ? 'Muy bueno' : place.rating >= 2.5 ? 'Bueno' : 'Regular'}</span>
          </div>
          ${place.audio_url ? `<audio controls src="${this.escapeHtml(place.audio_url)}" style="width:100%;height:36px;border-radius:6px;"></audio>` : ''}
        </div>
      `);

      popup.on('open', () => {
        this.selectedPlace = place;
        const card = document.getElementById(`place-card-${place.id}`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });

      const marker = new mapboxgl.Marker(el)
        .setLngLat([place.longitude, place.latitude])
        .setPopup(popup)
        .addTo(this.map);

      this.markerMap.set(place.id, marker);
    });
  }

  selectPlace(place: Place) {
    this.selectedPlace = place;
    const marker = this.markerMap.get(place.id);
    if (marker) {
      this.map.flyTo({ center: [place.longitude, place.latitude], zoom: 10, essential: true });
      const popup = marker.getPopup();
      if (popup && !popup.isOpen()) {
        marker.togglePopup();
      }
    }
  }

  highlightMarker(place: Place | null) {
    this.markerMap.forEach(m => {
      m.getElement().classList.remove('mapbox-marker--highlighted');
    });
    if (place) {
      const m = this.markerMap.get(place.id);
      if (m) m.getElement().classList.add('mapbox-marker--highlighted');
    }
  }

  getRatingLabel(rating: number): string {
    if (rating >= 4.5) return 'Excelente';
    if (rating >= 3.5) return 'Muy bueno';
    if (rating >= 2.5) return 'Bueno';
    return 'Regular';
  }

  filterByRating() {
    this.applyFilters();
  }

  applyFilters() {
    const text = this.searchText.toLowerCase().trim();
    this.filteredPlaces = this.places.filter(p => {
      const matchesRating = this.searchRating === 0 || p.rating >= this.searchRating;
      const matchesText = !text ||
        p.name.toLowerCase().includes(text) ||
        p.description.toLowerCase().includes(text);
      return matchesRating && matchesText;
    });
    this.addMarkersToMap();
  }

  clearSearch() {
    this.searchText = '';
    this.applyFilters();
  }

  goToProfile() {
    this.router.navigate(['/profile']);
  }

  goToAddPlace() {
    this.router.navigate(['/add-place']);
  }

  goToExplore() {
    this.router.navigate(['/explore']);
  }

  toggleSidebar() {
    this.sidebarOpen = !this.sidebarOpen;
    // El mapa siempre ocupa el 100% — no necesita recalcularse
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  // ===== Edición de lugar desde el mapa =====
  editingPlace: any = null;
  editPlaceForm = { name: '', description: '', rating: 5, imageUrl: '' };
  savingPlace = false;
  placeError = '';
  placeSuccess = '';

  isOwner(place: Place): boolean {
    return !!this.currentUser && this.currentUser.id === place.user_id;
  }

  openEditPlace(event: Event, place: Place) {
    event.stopPropagation();
    this.editingPlace = place;
    this.editPlaceForm = {
      name: place.name,
      description: place.description,
      rating: place.rating,
      imageUrl: place.image_url || ''
    };
    this.placeError = '';
    this.placeSuccess = '';
  }

  closeEditPlace() {
    this.editingPlace = null;
    this.placeError = '';
    this.placeSuccess = '';
  }

  setPlaceRating(star: number) {
    this.editPlaceForm.rating = star;
  }

  saveEditPlace() {
    if (!this.editPlaceForm.name.trim() || !this.editPlaceForm.description.trim()) {
      this.placeError = 'El nombre y la descripción son requeridos';
      return;
    }
    this.savingPlace = true;
    this.placeError = '';
    this.apiService.updatePlace(this.editingPlace.id, {
      name: this.editPlaceForm.name,
      description: this.editPlaceForm.description,
      rating: this.editPlaceForm.rating,
      image_url: this.editPlaceForm.imageUrl
    })
      .then(() => {
        this.placeSuccess = 'Lugar actualizado';
        this.savingPlace = false;
        this.loadPlaces();
        setTimeout(() => this.closeEditPlace(), 1200);
      })
      .catch((err: any) => {
        this.placeError = err.response?.data?.error || 'Error al guardar';
        this.savingPlace = false;
      });
  }

  // ===== AI CHAT =====

  detectUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          this.userLat = pos.coords.latitude;
          this.userLng = pos.coords.longitude;
        },
        () => { /* permiso denegado — ok */ }
      );
    }
  }

  toggleChat() {
    this.chatOpen = !this.chatOpen;
  }

  sendChatMessage(overrideText?: string) {
    const text = (overrideText ?? this.chatInput).trim();
    if (!text || this.chatLoading) return;

    this.chatMessages.push({ role: 'user', text });
    this.chatInput = '';
    this.chatLoading = true;
    this.scrollChatToBottom();

    const userLat = this.userLat ?? undefined;
    const userLng = this.userLng ?? undefined;
    const clientTime = new Date().toLocaleString('es-CO', {
      weekday: 'long', year: 'numeric', month: 'long',
      day: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    this.apiService.askAI(text, this.places, userLat, userLng, clientTime)
      .then(res => {
        const data = res.data;
        this.chatMessages.push({ role: 'ai', text: data.message, ids: data.ids });
        this.chatLoading = false;
        this.clearMapDrawings();
        this.applyAIHighlight(data.ids, data.action, data.message);
        if (data.mapCommand) this.applyMapCommand(data.mapCommand);
        this.scrollChatToBottom();
      })
      .catch(() => {
        this.chatMessages.push({ role: 'ai', text: 'Error al conectar con el asistente. Intenta de nuevo.' });
        this.chatLoading = false;
        this.scrollChatToBottom();
      });
  }

  private applyAIHighlight(ids: number[], action: string, message: string) {
    // Limpiar resaltados anteriores
    this.clearAIHighlights();
    if (!ids || ids.length === 0) return;

    this.aiHighlightedIds = ids;
    ids.forEach(id => {
      const marker = this.markerMap.get(id);
      if (marker) {
        marker.getElement().classList.add('mapbox-marker--ai');
      }
    });

    if (action === 'flyTo' && ids.length > 0) {
      const place = this.places.find(p => p.id === ids[0]);
      if (place) {
        this.map.flyTo({ center: [place.longitude, place.latitude], zoom: 12, essential: true });
      }
    } else if (action === 'highlight' && ids.length > 0) {
      // Calcular bounding box para mostrar todos los resultados
      const matched = this.places.filter(p => ids.includes(p.id));
      if (matched.length === 1) {
        this.map.flyTo({ center: [matched[0].longitude, matched[0].latitude], zoom: 10, essential: true });
      } else if (matched.length > 1) {
        const lngs = matched.map(p => p.longitude);
        const lats = matched.map(p => p.latitude);
        this.map.fitBounds(
          [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
          { padding: 80, maxZoom: 14, essential: true }
        );
      }
    }
  }

  private clearAIHighlights() {
    this.aiHighlightedIds.forEach(id => {
      const marker = this.markerMap.get(id);
      if (marker) marker.getElement().classList.remove('mapbox-marker--ai');
    });
    this.aiHighlightedIds = [];
  }

  // ===== MAP DRAWING — capas GeoJSON para que la IA dibuje en el mapa =====

  private initDrawingLayers() {
    this.map.addSource('ai-line', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    } as any);
    this.map.addSource('ai-fill', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    } as any);
    // Capa de relleno (círculos, polígonos)
    this.map.addLayer({
      id: 'ai-fill-layer', type: 'fill', source: 'ai-fill',
      paint: { 'fill-color': '#FF385C', 'fill-opacity': 0.15 }
    } as any);
    // Contorno del relleno
    this.map.addLayer({
      id: 'ai-fill-outline', type: 'line', source: 'ai-fill',
      paint: { 'line-color': '#FF385C', 'line-width': 2, 'line-opacity': 0.7 }
    } as any);
    // Capa de línea (rutas)
    this.map.addLayer({
      id: 'ai-line-layer', type: 'line', source: 'ai-line',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#0ea5e9', 'line-width': 3.5, 'line-dasharray': [2, 1] }
    } as any);
  }

  private circlePolygon(lat: number, lng: number, radiusKm: number): number[][] {
    const pts = 64;
    const coords: number[][] = [];
    for (let i = 0; i < pts; i++) {
      const angle = (i * 2 * Math.PI) / pts;
      const dx = radiusKm / (111.32 * Math.cos(lat * Math.PI / 180));
      const dy = radiusKm / 110.574;
      coords.push([lng + dx * Math.cos(angle), lat + dy * Math.sin(angle)]);
    }
    coords.push(coords[0]);
    return coords;
  }

  private clearMapDrawings() {
    const lineSrc = this.map.getSource('ai-line');
    const fillSrc = this.map.getSource('ai-fill');
    const empty: any = { type: 'FeatureCollection', features: [] };
    if (lineSrc) (lineSrc as mapboxgl.GeoJSONSource).setData(empty);
    if (fillSrc) (fillSrc as mapboxgl.GeoJSONSource).setData(empty);
    this.drawingMarkers.forEach(m => m.remove());
    this.drawingMarkers = [];
  }

  private applyMapCommand(cmd: any) {
    if (!cmd || !cmd.type || cmd.type === 'none') return;

    if (cmd.type === 'clear') { this.clearMapDrawings(); return; }

    const lineSrc = this.map.getSource('ai-line');
    const fillSrc = this.map.getSource('ai-fill');
    if (!lineSrc || !fillSrc) return;

    const setLine = (coords: number[][]) => {
      (lineSrc as mapboxgl.GeoJSONSource).setData({
        type: 'FeatureCollection',
        features: coords.length >= 2 ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties: {} }] : []
      } as any);
    };

    const setFill = (rings: number[][][]) => {
      (fillSrc as mapboxgl.GeoJSONSource).setData({
        type: 'FeatureCollection',
        features: rings.map(ring => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} }))
      } as any);
    };

    if (cmd.type === 'route') {
      const ids: number[] = Array.isArray(cmd.placeIds) ? cmd.placeIds : [];
      const coords = ids
        .map((id: number) => this.places.find(p => p.id === id))
        .filter((p): p is Place => !!p)
        .map(p => [p.longitude, p.latitude]);
      setLine(coords);
    }

    if (cmd.type === 'circle') {
      const ids: number[] = Array.isArray(cmd.placeIds) ? cmd.placeIds : [];
      let lat: number | null = null;
      let lng: number | null = null;
      if (ids.length > 0) {
        const place = this.places.find(p => p.id === ids[0]);
        if (place) { lat = place.latitude; lng = place.longitude; }
      }
      if (lat === null) { lat = this.userLat; lng = this.userLng; }
      if (lat === null || lng === null) return;
      const radiusKm = typeof cmd.radiusKm === 'number' && cmd.radiusKm > 0 ? cmd.radiusKm : 1;
      setFill([this.circlePolygon(lat, lng, radiusKm)]);
    }

    if (cmd.type === 'polygon') {
      const ids: number[] = Array.isArray(cmd.placeIds) ? cmd.placeIds : [];
      const pts = ids
        .map((id: number) => this.places.find(p => p.id === id))
        .filter((p): p is Place => !!p)
        .map(p => [p.longitude, p.latitude]);
      if (pts.length >= 3) setFill([[...pts, pts[0]]]);
      else if (pts.length === 2) setLine(pts);
    }

    if (cmd.type === 'pin') {
      const lat = typeof cmd.lat === 'number' ? cmd.lat : null;
      const lng = typeof cmd.lng === 'number' ? cmd.lng : null;
      if (lat === null || lng === null) return;
      const label = String(cmd.label || 'Punto').substring(0, 30);
      const el = document.createElement('div');
      el.className = 'ai-pin-marker';
      el.innerHTML = `<div class="ai-pin-dot"></div><div class="ai-pin-label">${label}</div>`;
      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([lng, lat])
        .addTo(this.map);
      this.drawingMarkers.push(marker);
    }

    if (cmd.type === 'searchOSM') {
      const query = String(cmd.query || '').trim();
      if (!query) return;
      // Si nearPlaceId, buscar cerca de ESE destino guardado
      if (cmd.nearPlaceId) {
        const anchor = this.places.find(p => p.id === cmd.nearPlaceId);
        if (anchor) {
          this.searchMapboxPOIs(query, anchor.latitude, anchor.longitude);
          return;
        }
      }
      this.searchMapboxPOIs(query);
    }
  }

  private async searchMapboxPOIs(query: string, centerLat?: number, centerLng?: number) {
    const osmTag = this.queryToOsmTag(query);
    // Usar centro explícito (cerca de un destino) o ubicación del usuario
    const lat = centerLat ?? this.userLat ?? null;
    const lng = centerLng ?? this.userLng ?? null;
    if (osmTag && lat != null && lng != null) {
      await this.searchOverpassPOIs(query, osmTag, lat, lng);
    } else {
      await this.searchMapboxGeocoding(query);
    }
  }

  /** Mapea términos en español a tags de OpenStreetMap */
  private queryToOsmTag(q: string): { key: string; value: string } | null {
    const query = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const map: Record<string, { key: string; value: string }> = {
      'restaurante': { key: 'amenity', value: 'restaurant' },
      'restaurantes': { key: 'amenity', value: 'restaurant' },
      'comida': { key: 'amenity', value: 'restaurant' },
      'almuerzo': { key: 'amenity', value: 'restaurant' },
      'hotel': { key: 'tourism', value: 'hotel' },
      'hoteles': { key: 'tourism', value: 'hotel' },
      'hostal': { key: 'tourism', value: 'hostel' },
      'hostales': { key: 'tourism', value: 'hostel' },
      'alojamiento': { key: 'tourism', value: 'hotel' },
      'farmacia': { key: 'amenity', value: 'pharmacy' },
      'farmacias': { key: 'amenity', value: 'pharmacy' },
      'drogueria': { key: 'amenity', value: 'pharmacy' },
      'droguerias': { key: 'amenity', value: 'pharmacy' },
      'hospital': { key: 'amenity', value: 'hospital' },
      'hospitales': { key: 'amenity', value: 'hospital' },
      'clinica': { key: 'amenity', value: 'clinic' },
      'supermercado': { key: 'shop', value: 'supermarket' },
      'supermercados': { key: 'shop', value: 'supermarket' },
      'mercado': { key: 'amenity', value: 'marketplace' },
      'tienda': { key: 'shop', value: 'convenience' },
      'banco': { key: 'amenity', value: 'bank' },
      'bancos': { key: 'amenity', value: 'bank' },
      'cajero': { key: 'amenity', value: 'atm' },
      'cajeros': { key: 'amenity', value: 'atm' },
      'cafe': { key: 'amenity', value: 'cafe' },
      'cafeteria': { key: 'amenity', value: 'cafe' },
      'cafeterias': { key: 'amenity', value: 'cafe' },
      'bar': { key: 'amenity', value: 'bar' },
      'bares': { key: 'amenity', value: 'bar' },
      'museo': { key: 'tourism', value: 'museum' },
      'museos': { key: 'tourism', value: 'museum' },
      'parque': { key: 'leisure', value: 'park' },
      'parques': { key: 'leisure', value: 'park' },
      'gasolinera': { key: 'amenity', value: 'fuel' },
      'gasolineras': { key: 'amenity', value: 'fuel' },
      'estacion de servicio': { key: 'amenity', value: 'fuel' },
      'colegio': { key: 'amenity', value: 'school' },
      'escuela': { key: 'amenity', value: 'school' },
      'universidad': { key: 'amenity', value: 'university' },
      'biblioteca': { key: 'amenity', value: 'library' },
      'iglesia': { key: 'amenity', value: 'place_of_worship' },
      'iglesias': { key: 'amenity', value: 'place_of_worship' },
      'gym': { key: 'leisure', value: 'fitness_centre' },
      'gimnasio': { key: 'leisure', value: 'fitness_centre' },
    };

    if (map[query]) return map[query];
    for (const key of Object.keys(map)) {
      if (query.includes(key) || key.includes(query)) return map[key];
    }
    return null;
  }

  /** Busca POIs con Overpass API (OpenStreetMap) — cobertura completa en Colombia */
  private async searchOverpassPOIs(
    label: string,
    tag: { key: string; value: string },
    lat: number, lng: number,
    contextMsg?: string
  ) {
    const radius = 3000;
    const oq = `[out:json][timeout:20];(node["${tag.key}"="${tag.value}"](around:${radius},${lat},${lng});way["${tag.key}"="${tag.value}"](around:${radius},${lat},${lng}););out center 10;`;

    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(oq)}`
      });
      const data = await res.json();
      const elements: any[] = (data.elements || []).slice(0, 10);

      const bounds = new mapboxgl.LngLatBounds();
      elements.forEach((elem: any) => {
        const eLat: number = elem.lat ?? elem.center?.lat;
        const eLng: number = elem.lon ?? elem.center?.lon;
        if (!eLat || !eLng) return;

        const name = (elem.tags?.name || label).substring(0, 35);
        const addr = [elem.tags?.['addr:street'], elem.tags?.['addr:housenumber']].filter(Boolean).join(' ');
        const phone = elem.tags?.phone || elem.tags?.['contact:phone'] || '';

        const el = document.createElement('div');
        el.className = 'mapbox-poi-marker';
        el.innerHTML = `<div class="mapbox-poi-dot"></div><div class="mapbox-poi-label">${name}</div>`;

        const popup = new mapboxgl.Popup({ offset: 20, closeButton: false })
          .setHTML(`<strong>${name}</strong>${addr ? `<br><small>📍 ${addr}</small>` : ''}${phone ? `<br><small>📞 ${phone}</small>` : ''}`);

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([eLng, eLat])
          .setPopup(popup)
          .addTo(this.map);
        this.drawingMarkers.push(marker);
        bounds.extend([eLng, eLat]);
      });

      if (elements.length === 1) {
        const e = elements[0];
        this.map.flyTo({ center: [e.lon ?? e.center.lon, e.lat ?? e.center.lat], zoom: 17 });
      } else if (elements.length > 1) {
        this.map.fitBounds(bounds, { padding: 80, maxZoom: 16 });
      }

      this.chatMessages.push({
        role: 'ai',
        text: elements.length > 0
          ? `Encontré ${elements.length} ${label} cerca de ti 📍 (haz clic para ver detalles)`
          : `No encontré ${label} en un radio de 3km. ¿Quieres que busque más lejos?`
      });
      this.scrollChatToBottom();
    } catch (e) {
      console.error('Overpass error:', e);
      await this.searchMapboxGeocoding(label);
    }
  }

  /** Fallback: Mapbox Geocoding para nombres de lugares específicos */
  private async searchMapboxGeocoding(query: string) {
    let url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?limit=8&language=es&access_token=${MAPBOX_TOKEN}`;
    if (this.userLat != null && this.userLng != null)
      url += `&proximity=${this.userLng},${this.userLat}`;

    try {
      const res = await fetch(url);
      const data = await res.json();
      const features: any[] = data.features || [];

      const bounds = new mapboxgl.LngLatBounds();
      features.forEach((feat: any) => {
        const [fLng, fLat] = feat.center;
        const name = (feat.text || query).substring(0, 35);
        const el = document.createElement('div');
        el.className = 'mapbox-poi-marker';
        el.innerHTML = `<div class="mapbox-poi-dot"></div><div class="mapbox-poi-label">${name}</div>`;
        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([fLng, fLat])
          .setPopup(new mapboxgl.Popup({ offset: 20, closeButton: false })
            .setHTML(`<strong>${name}</strong><br><small>${feat.place_name || ''}</small>`))
          .addTo(this.map);
        this.drawingMarkers.push(marker);
        bounds.extend([fLng, fLat]);
      });

      if (features.length === 1) this.map.flyTo({ center: features[0].center, zoom: 15 });
      else if (features.length > 1) this.map.fitBounds(bounds, { padding: 80, maxZoom: 15 });

      this.chatMessages.push({
        role: 'ai',
        text: features.length > 0
          ? `Encontré ${features.length} resultado(s) para "${query}" 📍`
          : `No encontré "${query}". Intenta con un término diferente.`
      });
      this.scrollChatToBottom();
    } catch (e) {
      console.error('Mapbox geocoding error:', e);
    }
  }

  clearChat() {
    this.chatMessages = [];
    this.clearAIHighlights();
    this.clearMapDrawings();
    this.chatOpen = false;
  }

  sendQuickPrompt(prompt: string) {
    if (this.chatLoading) return;
    this.chatInput = prompt;
    this.sendChatMessage();
  }

  startVoiceInput() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      this.chatMessages.push({ role: 'ai', text: 'Tu navegador no soporta entrada de voz. Usa Chrome o Edge.' });
      return;
    }
    if (this.voiceListening) return;
    this.voiceListening = true;
    const recog = new SR();
    recog.lang = 'es-CO';
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recog.onresult = (e: any) => {
      const transcript: string = e.results[0][0].transcript;
      this.voiceListening = false;
      this.chatInput = transcript;
      this.sendChatMessage();
    };
    recog.onerror = () => { this.voiceListening = false; };
    recog.onend = () => { this.voiceListening = false; };
    recog.start();
  }

  onChatKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendChatMessage();
    }
  }

  private scrollChatToBottom() {
    setTimeout(() => {
      const el = document.querySelector('.chat-messages');
      if (el) el.scrollTop = el.scrollHeight;
    }, 60);
  }
}

