export interface User {
  id: number;
  username: string;
  email: string;
  password?: string;
  avatar_url?: string;
  bio?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Place {
  id: number;
  user_id: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  rating: number;
  visit_date: Date;
  image_url?: string;
  photo_url?: string;
  audio_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Comment {
  id: number;
  place_id: number;
  user_id: number;
  content: string;
  created_at: Date;
  updated_at: Date;
}

export interface Badge {
  id: number;
  place_id: number;
  user_id: number;
  badge_type: string;
  created_at: Date;
}

export interface Flag {
  id: number;
  place_id: number;
  user_id: number;
  flag_color: string;
  created_at: Date;
}

export interface Recommendation {
  id: number;
  place_id: number;
  user_id: number;
  recommendation_text: string;
  created_at: Date;
}
