import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.obterToken();

  const urlFinal =
    environment.apiBaseUrl && req.url.startsWith('/api')
      ? `${environment.apiBaseUrl.replace(/\/$/, '')}${req.url}`
      : req.url;

  const isAuthEndpoint = req.url.includes('/api/auth/');

  const authReq = req.clone({
    url: urlFinal,
    setHeaders: token && !isAuthEndpoint ? { Authorization: `Bearer ${token}` } : {}
  });

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isAuthEndpoint) {
        authService.logout();
      }
      return throwError(() => err);
    })
  );
};
