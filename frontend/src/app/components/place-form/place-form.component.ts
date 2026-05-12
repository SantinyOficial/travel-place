import { Component, ViewChild, ElementRef, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { NavbarComponent } from '../navbar/navbar.component';

@Component({
  selector: 'app-place-form',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  templateUrl: './place-form.component.html',
  styleUrl: './place-form.component.css'
})
export class PlaceFormComponent implements OnDestroy {
  @ViewChild('videoEl') videoEl!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasEl') canvasEl!: ElementRef<HTMLCanvasElement>;

  loading = false;
  locating = false;
  error = '';
  success = '';

  // -------- Cámara --------
  cameraActive = false;
  capturedPhoto: string | null = null;
  capturedPhotoBlob: Blob | null = null;
  private cameraStream: MediaStream | null = null;

  // -------- Audio --------
  audioRecording = false;
  audioProcessing = false;
  audioRecorded = false;
  audioPlaybackUrl: string | null = null;
  audioBlob: Blob | null = null;
  audioTimer = 0;
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private audioInterval: ReturnType<typeof setInterval> | null = null;

  form = {
    name: '',
    description: '',
    latitude: null as number | null,
    longitude: null as number | null,
    rating: 5,
    visitDate: new Date().toISOString().split('T')[0],
    imageUrl: ''
  };

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnDestroy() {
    this.stopCamera();
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
    if (this.audioInterval) clearInterval(this.audioInterval);
    if (this.audioPlaybackUrl) URL.revokeObjectURL(this.audioPlaybackUrl);
  }

  // =================== CÁMARA ===================

  async openCamera() {
    this.error = '';
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      this.cameraActive = true;
      this.cdr.detectChanges();
      if (this.videoEl) {
        this.videoEl.nativeElement.srcObject = this.cameraStream;
      }
    } catch (err: any) {
      this.error = 'No se pudo acceder a la cámara: ' + (err.message || 'Permiso denegado');
    }
  }

  capturePhoto() {
    if (!this.videoEl || !this.canvasEl) return;
    const video = this.videoEl.nativeElement;
    const canvas = this.canvasEl.nativeElement;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0);
    this.capturedPhoto = canvas.toDataURL('image/jpeg', 0.85);
    canvas.toBlob((blob) => {
      this.capturedPhotoBlob = blob;
    }, 'image/jpeg', 0.85);
    this.stopCamera();
  }

  stopCamera() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(t => t.stop());
      this.cameraStream = null;
    }
    this.cameraActive = false;
  }

  retakePhoto() {
    this.capturedPhoto = null;
    this.capturedPhotoBlob = null;
    this.openCamera();
  }

  removePhoto() {
    this.capturedPhoto = null;
    this.capturedPhotoBlob = null;
    this.stopCamera();
  }

  onPhotoFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.capturedPhotoBlob = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      this.capturedPhoto = e.target?.result as string;
    };
    reader.readAsDataURL(file);
    // Reset input para permitir seleccionar el mismo archivo de nuevo
    input.value = '';
  }

  // =================== AUDIO ===================

  async startAudioRecording() {
    this.error = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioChunks = [];
      this.audioTimer = 0;

      this.mediaRecorder = new MediaRecorder(stream);
      this.mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.audioChunks.push(e.data);
      };
      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        this.audioBlob = blob;
        if (this.audioPlaybackUrl) URL.revokeObjectURL(this.audioPlaybackUrl);
        this.audioPlaybackUrl = URL.createObjectURL(blob);
        this.audioProcessing = false;
        this.audioRecorded = true;
        stream.getTracks().forEach(t => t.stop());
        this.cdr.detectChanges();
      };
      this.mediaRecorder.start();
      this.audioRecording = true;

      this.audioInterval = setInterval(() => {
        this.audioTimer++;
        this.cdr.detectChanges();
      }, 1000);
    } catch (err: any) {
      this.error = 'No se pudo acceder al micrófono: ' + (err.message || 'Permiso denegado');
    }
  }

  stopAudioRecording() {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.audioProcessing = true;
      this.mediaRecorder.stop();
    }
    this.audioRecording = false;
    if (this.audioInterval) {
      clearInterval(this.audioInterval);
      this.audioInterval = null;
    }
  }

  deleteAudio() {
    this.audioBlob = null;
    if (this.audioPlaybackUrl) {
      URL.revokeObjectURL(this.audioPlaybackUrl);
      this.audioPlaybackUrl = null;
    }
    this.audioRecorded = false;
    this.audioProcessing = false;
    this.audioTimer = 0;
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  // =================== UBICACIÓN ===================

  getCurrentLocation() {
    if (!navigator.geolocation) {
      this.error = 'Geolocalización no disponible en este navegador';
      return;
    }
    this.locating = true;
    this.error = '';
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.form.latitude = parseFloat(position.coords.latitude.toFixed(6));
        this.form.longitude = parseFloat(position.coords.longitude.toFixed(6));
        this.locating = false;
      },
      (err) => {
        this.error = 'No se pudo obtener la ubicación: ' + err.message;
        this.locating = false;
      },
      { timeout: 10000 }
    );
  }

  setRating(value: number) {
    this.form.rating = value;
  }

  isValidUrl(url: string): boolean {
    try {
      const u = new URL(url);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  // =================== SUBMIT ===================

  onSubmit() {
    this.error = '';
    this.success = '';

    const name = this.form.name.trim();
    const description = this.form.description.trim();

    if (!name) {
      this.error = 'El nombre del lugar es requerido';
      return;
    }
    if (name.length < 3) {
      this.error = 'El nombre debe tener al menos 3 caracteres';
      return;
    }
    if (description.length < 10) {
      this.error = 'La descripción debe tener al menos 10 caracteres';
      return;
    }
    if (this.form.latitude === null || this.form.longitude === null) {
      this.error = 'Las coordenadas son requeridas. Usa "Mi ubicación" o ingrésalas manualmente';
      return;
    }
    if (this.form.latitude < -90 || this.form.latitude > 90) {
      this.error = 'La latitud debe estar entre -90 y 90';
      return;
    }
    if (this.form.longitude < -180 || this.form.longitude > 180) {
      this.error = 'La longitud debe estar entre -180 y 180';
      return;
    }
    if (this.form.rating < 1 || this.form.rating > 5) {
      this.error = 'La calificación debe ser entre 1 y 5 estrellas';
      return;
    }
    if (this.form.imageUrl.trim() && !this.isValidUrl(this.form.imageUrl.trim())) {
      this.error = 'La URL de imagen no es válida';
      return;
    }

    this.loading = true;
    const visitDate = this.form.visitDate ? new Date(this.form.visitDate) : new Date();

    this.apiService.createPlace(
      this.form.name.trim(),
      this.form.description.trim(),
      this.form.latitude,
      this.form.longitude,
      this.form.rating,
      visitDate,
      this.form.imageUrl.trim() || undefined,
      this.capturedPhotoBlob || undefined,
      this.audioBlob || undefined
    )
      .then(() => {
        this.success = '¡Lugar agregado exitosamente!';
        this.loading = false;
        setTimeout(() => this.router.navigate(['/map']), 1500);
      })
      .catch((err: any) => {
        this.error = err.response?.data?.error || 'Error al guardar el lugar';
        this.loading = false;
      });
  }

  cancel() {
    this.router.navigate(['/map']);
  }
}

