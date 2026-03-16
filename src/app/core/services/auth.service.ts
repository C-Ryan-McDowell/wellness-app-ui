import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../models/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router = inject(Router);
  private http = inject(HttpClient);

  token = signal<string | null>(null);
  isAuthenticated = computed(() => this.token() !== null);

  login(username: string, password: string): Observable<void> {
    return this.http
      .post<LoginResponse>(`${environment.apiBaseUrl}/api/auth/login`, { username, password })
      .pipe(
        tap((response) => {
          this.token.set(response.token);
          this.router.navigate(['/dashboard']);
        }),
        map(() => void 0)
      );
  }

  logout(): void {
    this.token.set(null);
    this.router.navigate(['/login']);
  }
}
