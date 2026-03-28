import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export function roleGuard(allowedRoles: string[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.isBypassMode) return true;

    if (allowedRoles.includes(authService.currentRole() ?? '')) return true;

    router.navigate(['/dashboard']);
    return false;
  };
}
