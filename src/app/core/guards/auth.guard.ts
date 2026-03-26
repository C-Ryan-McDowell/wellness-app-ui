import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * The bypass short-circuit is intentional for local development only.
 * In any non-local build, isBypassMode is false and the guard enforces isAuthenticated().
 * Do not remove this check or widen bypass behavior beyond the existing local-dev scope.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isBypassMode) {
    return true;
  }

  if (authService.isAuthenticated()) {
    return true;
  }

  router.navigate(['/login']);
  return false;
};
