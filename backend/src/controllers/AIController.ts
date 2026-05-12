import { Request, Response } from 'express';
import { Mistral } from '@mistralai/mistralai';

const mistral = new Mistral({ apiKey: process.env.MISTRAL_API_KEY || '' });

interface PlaceCtx {
  id: number;
  name: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  distKm?: number;
}

interface MapCommand {
  type: 'route' | 'circle' | 'polygon' | 'pin' | 'clear' | 'searchOSM' | 'none';
  placeIds?: number[];
  radiusKm?: number;
  lat?: number;
  lng?: number;
  label?: string;
  query?: string;
  nearPlaceId?: number;
}

interface AIResponse {
  ids: number[];
  message: string;
  action: 'highlight' | 'flyTo' | 'none';
  mapCommand: MapCommand;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export class AIController {
  static async chat(req: Request, res: Response) {
    const { message, places, userLat, userLng, clientTime } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0)
      return res.status(400).json({ error: 'Se requiere un mensaje' });
    if (!places || !Array.isArray(places))
      return res.status(400).json({ error: 'Se requiere la lista de lugares' });
    if (message.trim().length > 500)
      return res.status(400).json({ error: 'El mensaje es demasiado largo' });

    const hasLocation = userLat != null && userLng != null;
    const uLat = hasLocation ? Number(userLat) : null;
    const uLng = hasLocation ? Number(userLng) : null;

    const ctx: PlaceCtx[] = places.slice(0, 100).map((p: any) => {
      const place: PlaceCtx = {
        id: Number(p.id),
        name: String(p.name || ''),
        description: String(p.description || '').substring(0, 80),
        lat: Number(p.latitude),
        lng: Number(p.longitude),
        rating: Number(p.rating)
      };
      if (uLat !== null && uLng !== null)
        place.distKm = Math.round(haversineKm(uLat, uLng, place.lat, place.lng) * 10) / 10;
      return place;
    });

    const sorted = hasLocation
      ? [...ctx].sort((a, b) => (a.distKm ?? 9999) - (b.distKm ?? 9999))
      : [...ctx].sort((a, b) => b.rating - a.rating);

    const locationLine = hasLocation
      ? `Ubicacion del usuario: lat=${uLat!.toFixed(5)}, lng=${uLng!.toFixed(5)}`
      : 'Ubicacion del usuario: no disponible';

    const timeLine = typeof clientTime === 'string'
      ? `Hora y dia actual del usuario: ${clientTime.substring(0, 80)}`
      : '';

    const placesLines = sorted.map(p =>
      `ID:${p.id} | "${p.name}" | rating:${p.rating}${hasLocation ? ` | dist:${p.distKm}km` : ''} | lat:${p.lat} lng:${p.lng} | ${p.description.substring(0, 60)}`
    ).join('\n');

    const systemPrompt = `Eres TravelIA, asistente de viajes de TravelPlace. Controlas el mapa directamente.
${timeLine ? `\n=== CONTEXTO TEMPORAL ===\n${timeLine}\n` : ''}
=== VOCABULARIO CLAVE — distingue siempre ===
- "destino" / "destinos"   = sitio registrado por el usuario en TravelPlace (lista abajo)
- "mi ubicacion" / "yo"    = coordenadas GPS actuales del usuario
- "buscar en mapa"          = POIs reales de OpenStreetMap (restaurantes, hoteles, farmacias, etc.)

=== DATOS ===
${locationLine}

DESTINOS GUARDADOS EN TRAVELPLACE (${sorted.length}${hasLocation ? ', ordenados por distancia' : ', por rating'}):
${placesLines}

=== RESPONDE SIEMPRE CON ESTE JSON ===
{
  "ids": [IDs de destinos a resaltar],
  "message": "texto en espanol, max 150 chars",
  "action": "highlight | flyTo | none",
  "mapCommand": {
    "type": "route | circle | polygon | pin | clear | searchOSM | none",
    "placeIds": [IDs de destinos en orden],
    "radiusKm": numero,
    "lat": numero, "lng": numero,
    "label": "texto",
    "query": "termino a buscar en OSM",
    "nearPlaceId": ID_del_destino_cerca_del_cual_buscar
  }
}

=== CUÁNDO USAR CADA type ===
- route    : linea azul entre destinos (placeIds en orden). "ruta entre mis destinos", "recorrido"
- circle   : circulo rojo. placeIds[0]=centrado en ese destino; placeIds vacio=centrado en usuario
- polygon  : area roja conectando destinos (min 3 placeIds)
- pin      : clavar pin en lat/lng con label
- clear    : borrar todos los dibujos del mapa
- searchOSM: buscar POIs REALES en el mapa (restaurantes, hoteles, farmacias, supermercados, etc.)
             - query = termino a buscar
             - nearPlaceId = ID del destino CERCA DEL CUAL buscar (omitir para buscar cerca del usuario)
- none     : solo texto, sin dibujo

=== EJEMPLOS COMBINADOS ===
"restaurantes cerca de mi"
  → ids=[], action=none, type=searchOSM, query="restaurantes"

"hay farmacias cerca de mi destino [nombre]"
  → ids=[ID de ese destino], action=flyTo, type=searchOSM, query="farmacias", nearPlaceId=<ese ID>

"que hoteles hay cerca de mis mejores destinos"
  → ids=[top por rating], action=highlight, type=searchOSM, query="hoteles", nearPlaceId=<ID del mejor destino>

"traza ruta entre mis 3 destinos mas cercanos"
  → ids=[3 IDs], action=highlight, type=route, placeIds=[esos 3 IDs en orden]

"cual de mis destinos esta mas cerca de un hospital"
  → ids=[destino mas cercano], action=flyTo, type=searchOSM, query="hospital", nearPlaceId=<ese ID>

"muestra el area entre todos mis destinos"
  → ids=[todos], action=highlight, type=polygon, placeIds=[todos los IDs]

"donde estoy"
  → ids=[destino mas cercano], action=flyTo, type=none, message con distancia real

"limpia el mapa"
  → ids=[], action=none, type=clear`;

    try {
      const response = await mistral.chat.complete({
        model: 'mistral-small-latest',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message.trim() }
        ],
        responseFormat: { type: 'json_object' },
        maxTokens: 500,
        temperature: 0.2
      });

      const raw = response.choices?.[0]?.message?.content ?? '{}';
      const content = typeof raw === 'string' ? raw : JSON.stringify(raw);

      let parsed: AIResponse;
      try {
        parsed = JSON.parse(content);
        const validIds = new Set(sorted.map(p => p.id));

        parsed.ids = Array.isArray(parsed.ids)
          ? parsed.ids.map(Number).filter(n => !isNaN(n) && validIds.has(n))
          : [];
        parsed.message = String(parsed.message || 'Sin respuesta').substring(0, 250);
        parsed.action = ['highlight', 'flyTo', 'none'].includes(parsed.action) ? parsed.action : 'none';
        if (parsed.ids.length === 1 && parsed.action === 'none') parsed.action = 'flyTo';
        if (parsed.ids.length > 1 && parsed.action === 'none') parsed.action = 'highlight';

        const validCmds = ['route', 'circle', 'polygon', 'pin', 'clear', 'searchOSM', 'none'];
        if (!parsed.mapCommand || !validCmds.includes(parsed.mapCommand?.type)) {
          parsed.mapCommand = { type: 'none' };
        } else {
          const cmd = parsed.mapCommand;
          cmd.placeIds = Array.isArray(cmd.placeIds)
            ? cmd.placeIds.map(Number).filter(n => !isNaN(n) && validIds.has(n))
            : [];
          cmd.radiusKm = typeof cmd.radiusKm === 'number' && cmd.radiusKm > 0 ? Math.min(cmd.radiusKm, 500) : undefined;
          cmd.lat = typeof cmd.lat === 'number' ? cmd.lat : undefined;
          cmd.lng = typeof cmd.lng === 'number' ? cmd.lng : undefined;
          cmd.label = typeof cmd.label === 'string' ? cmd.label.substring(0, 50) : undefined;
          cmd.query = typeof cmd.query === 'string' ? cmd.query.substring(0, 100) : undefined;
          cmd.nearPlaceId = typeof cmd.nearPlaceId === 'number' && validIds.has(cmd.nearPlaceId) ? cmd.nearPlaceId : undefined;
        }
      } catch {
        parsed = { ids: [], message: 'No pude procesar la respuesta.', action: 'none', mapCommand: { type: 'none' } };
      }

      return res.json(parsed);
    } catch (error: any) {
      console.error('Error Mistral AI:', error.message);
      return res.status(500).json({
        ids: [], message: 'El asistente no esta disponible.', action: 'none', mapCommand: { type: 'none' }
      });
    }
  }
}
