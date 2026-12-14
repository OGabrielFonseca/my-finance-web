import type { HttpContext } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '@env/environment';
import type { Observable } from 'rxjs';

import type {
  ForgotPasswordRequest,
  GoogleLoginRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  TokenResponse,
  User,
} from './auth.model';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);

  login(body: LoginRequest, context?: HttpContext): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${environment.apiUrl}/auth/login`, body, { context });
  }

  register(body: RegisterRequest, context?: HttpContext): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${environment.apiUrl}/auth/register`, body, { context });
  }

  google(body: GoogleLoginRequest, context?: HttpContext): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(`${environment.apiUrl}/auth/google`, body, { context });
  }

  /** Sempre 202, exista ou não a conta (a API não revela quais e-mails estão cadastrados). */
  forgotPassword(body: ForgotPasswordRequest, context?: HttpContext): Observable<null> {
    return this.http.post<null>(`${environment.apiUrl}/auth/forgot-password`, body, { context });
  }

  resetPassword(body: ResetPasswordRequest, context?: HttpContext): Observable<null> {
    return this.http.post<null>(`${environment.apiUrl}/auth/reset-password`, body, { context });
  }

  me(): Observable<User> {
    return this.http.get<User>(`${environment.apiUrl}/me`);
  }
}
