import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.refreshCurrentUser().pipe(
    map((user) =>
      user.role === 'admin'
        ? true
        : router.createUrlTree(['/dashboard'])
    ),
    catchError((error: unknown) => {
      console.error('Could not verify administrator access', error);
      return of(router.createUrlTree(['/dashboard']));
    })
  );
};
