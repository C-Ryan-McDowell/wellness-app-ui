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

  /**
   * Reads the static auth bypass flag from environment.authBypass.
   * This is true only for local development in environment.ts.
   * In production builds, environment.prod.ts always sets this to false.
   * When bypass is active, hasAccess short-circuits to true so no token is required locally.
   */
  readonly isBypassMode = environment.authBypass;

  token = signal<string | null>(null);
  role = signal<string | null>(null);
  hasAccess = computed(() => this.isBypassMode || this.token() !== null);
  isAuthenticated = computed(() => this.token() !== null);
  currentRole = computed(() => (this.isBypassMode ? null : this.role()));

  login(username: string, password: string): Observable<void> {
    return this.http
      .post<LoginResponse>(`${environment.apiBaseUrl}/api/auth/login`, { username, password })
      .pipe(
        tap((response) => {
          this.token.set(response.token);
          this.role.set(response.role);
          this.router.navigate(['/dashboard']);
        }),
        map(() => void 0)
      );
  }

  logout(): void {
    this.token.set(null);
    this.role.set(null);
    this.router.navigate(['/login']);
  }
}
