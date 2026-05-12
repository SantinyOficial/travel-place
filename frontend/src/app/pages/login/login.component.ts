import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  isLogin = true;
  loading = false;
  error = '';

  // Partículas decorativas (pins flotantes)
  particles = Array.from({ length: 10 }, (_, i) => ({ size: [18, 14, 22, 12, 20, 16, 14, 10, 24, 11][i] }));

  loginForm = {
    email: '',
    password: ''
  };

  registerForm = {
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  };

  constructor(private authService: AuthService, private router: Router) {}

  toggleMode() {
    this.isLogin = !this.isLogin;
    this.error = '';
  }

  onLogin() {
    if (!this.loginForm.email || !this.loginForm.password) {
      this.error = 'Por favor completa todos los campos';
      return;
    }

    this.loading = true;
    this.authService.login(this.loginForm.email, this.loginForm.password)
      .then(() => {
        this.router.navigate(['/map']);
      })
      .catch((err: any) => {
        this.error = err.response?.data?.error || 'Error al iniciar sesión';
        this.loading = false;
      });
  }

  onRegister() {
    if (!this.registerForm.username || !this.registerForm.email || !this.registerForm.password || !this.registerForm.confirmPassword) {
      this.error = 'Por favor completa todos los campos';
      return;
    }

    if (this.registerForm.password !== this.registerForm.confirmPassword) {
      this.error = 'Las contraseñas no coinciden';
      return;
    }

    if (this.registerForm.password.length < 6) {
      this.error = 'La contraseña debe tener al menos 6 caracteres';
      return;
    }

    this.loading = true;
    this.authService.register(this.registerForm.username, this.registerForm.email, this.registerForm.password)
      .then(() => {
        this.router.navigate(['/map']);
      })
      .catch((err: any) => {
        this.error = err.response?.data?.error || 'Error al registrarse';
        this.loading = false;
      });
  }
}
