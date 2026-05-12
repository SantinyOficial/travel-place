import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  /** Pestaña activa: 'map' | 'explore' */
  @Input() activePage: 'map' | 'explore' = 'map';

  constructor(private router: Router, private authService: AuthService) {}

  goToMap()     { this.router.navigate(['/map']); }
  goToExplore() { this.router.navigate(['/explore']); }
  goToProfile() { this.router.navigate(['/profile']); }
  goToAddPlace(){ this.router.navigate(['/add-place']); }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
