import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MenuItem } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { PanelMenuModule } from 'primeng/panelmenu';
import { ButtonModule } from 'primeng/button';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, ToastModule, PanelMenuModule, ButtonModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  authService = inject(AuthService);

  menuItems: MenuItem[] = [
    { label: 'Dashboard', icon: 'pi pi-home', routerLink: '/dashboard' },
    { label: 'Nutrition', icon: 'pi pi-apple', routerLink: '/nutrition' },
    { label: 'Fasting', icon: 'pi pi-clock', routerLink: '/fasting' },
    { label: 'Weight', icon: 'pi pi-chart-line', routerLink: '/weight' },
    { label: 'Exercise', icon: 'pi pi-bolt', routerLink: '/exercise' },
    { label: 'Meditation', icon: 'pi pi-heart', routerLink: '/meditation' }
  ];
}
