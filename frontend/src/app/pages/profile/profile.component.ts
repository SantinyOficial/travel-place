import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  loading = true;
  saving = false;
  message = '';
  error = '';

  // --- Lugares del usuario ---
  places: any[] = [];
  placesLoading = false;

  // --- Modal edición de lugar ---
  editingPlace: any = null;
  editPlaceForm = {
    name: '',
    description: '',
    rating: 5,
    imageUrl: ''
  };
  savingPlace = false;
  placeError = '';
  placeSuccess = '';

  editForm = {
    username: '',
    bio: '',
    avatarUrl: ''
  };

  constructor(
    private authService: AuthService,
    private apiService: ApiService,
    private router: Router
  ) {
    this.user = this.authService.getCurrentUser();
  }

  ngOnInit() {
    if (!this.user) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadProfile();
  }

  loadProfile() {
    this.loading = true;
    this.apiService.getProfile()
      .then(response => {
        const user = response.data.user as User;
        this.user = user;
        this.editForm.username = user.username;
        this.editForm.bio = user.bio || '';
        this.editForm.avatarUrl = user.avatar_url || '';
        this.loading = false;
        this.loadUserPlaces(user.id);
      })
      .catch(() => {
        this.error = 'Error cargando perfil';
        this.loading = false;
      });
  }

  loadUserPlaces(userId: number) {
    this.placesLoading = true;
    this.apiService.getUserPlaces(userId)
      .then(response => {
        this.places = response.data.places || [];
        this.placesLoading = false;
      })
      .catch(() => { this.placesLoading = false; });
  }

  getStars(rating: number): number[] {
    return Array.from({ length: Math.round(rating) }, (_, i) => i + 1);
  }

  openEditPlace(place: any) {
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
        this.loadUserPlaces(this.user!.id);
        setTimeout(() => this.closeEditPlace(), 1200);
      })
      .catch((err: any) => {
        this.placeError = err.response?.data?.error || 'Error al guardar';
        this.savingPlace = false;
      });
  }

  deletePlace(placeId: number) {
    if (!confirm('¿Eliminar este lugar permanentemente?')) return;
    this.apiService.deletePlace(placeId)
      .then(() => {
        this.places = this.places.filter(p => p.id !== placeId);
        if (this.editingPlace?.id === placeId) this.closeEditPlace();
      })
      .catch(() => alert('Error al eliminar el lugar'));
  }

  saveProfile() {
    if (!this.editForm.username) {
      this.error = 'El nombre de usuario es requerido';
      return;
    }

    this.saving = true;
    this.error = '';
    this.message = '';

    this.apiService.updateProfile(
      this.editForm.username,
      this.editForm.avatarUrl,
      this.editForm.bio
    )
      .then(() => {
        this.message = 'Perfil actualizado exitosamente';
        this.loadProfile();
        this.saving = false;
        setTimeout(() => this.message = '', 3000);
      })
      .catch((error: any) => {
        this.error = error.response?.data?.error || 'Error al actualizar perfil';
        this.saving = false;
      });
  }

  goBack() {
    this.router.navigate(['/map']);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
