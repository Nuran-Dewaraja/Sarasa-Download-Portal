// login.service.ts - Updated to work with AuthService
import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { LoginReq } from '../Models/login';
import { Router } from '@angular/router';

export interface LoginData {
  userName: string;
  email: string;
  userId: number;
  role: string;
  token: string;
}

export interface LoginResponse {
  statusCode: number;
  message: string;
  isSuccess: boolean;
  data?: LoginData;
}

export interface UserData {
  userName: string;
  email: string;
  userId: number;
  role: string;
}

@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private currentUserSubject = new BehaviorSubject<UserData | null>(null);
  private tokenSubject = new BehaviorSubject<string | null>(null);
  private logoutTimer: any;

  private readonly AUTH_TOKEN_KEY = 'authToken';
  private readonly USER_DATA_KEY = 'currentUser';
  private readonly EXPIRY_TIME_KEY = 'tokenExpiryTime';

  private http = inject(HttpClient);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  constructor() {
    // Only load stored auth data if we're in the browser
    if (this.isBrowser()) {
      this.loadStoredAuthData();
    }
  }

  get currentUser(): Observable<UserData | null> {
    return this.currentUserSubject.asObservable();
  }

  get token(): Observable<string | null> {
    return this.tokenSubject.asObservable();
  }

  isLoggedIn(): boolean {
    return this.tokenSubject.value !== null && !this.isTokenExpired(this.tokenSubject.value!);
  }

  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private saveToStorage(key: string, value: string): void {
    if (this.isBrowser()) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        console.warn('Failed to save to localStorage:', error);
      }
    }
  }

  private getFromStorage(key: string): string | null {
    if (this.isBrowser()) {
      try {
        return localStorage.getItem(key);
      } catch (error) {
        console.warn('Failed to read from localStorage:', error);
        return null;
      }
    }
    return null;
  }

  private removeFromStorage(key: string): void {
    if (this.isBrowser()) {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.warn('Failed to remove from localStorage:', error);
      }
    }
  }

  private setAuthData(authData: LoginData): void {
    this.saveToStorage(this.AUTH_TOKEN_KEY, authData.token);

    const user: UserData = {
      userName: authData.userName,
      email: authData.email,
      userId: authData.userId,
      role: authData.role
    };
    this.saveToStorage(this.USER_DATA_KEY, JSON.stringify(user));

    // Save expiry time separately
    try {
      const payload = JSON.parse(atob(authData.token.split('.')[1]));
      const expTime = payload.exp * 1000;
      this.saveToStorage(this.EXPIRY_TIME_KEY, expTime.toString());
    } catch (error) {
      console.error('Error decoding token expiry:', error);
    }

    this.currentUserSubject.next(user);
    this.tokenSubject.next(authData.token);

    this.startAutoLogout(authData.token);
  }

  // Removed navigation logic from here since AuthService will handle it
  login(user: LoginReq): Observable<LoginResponse> {
    return new Observable<LoginResponse>((observer) => {
      this.http.post<LoginResponse>('https://localhost:7064/api/auth/login', user).subscribe({
        next: (response) => {
          if (response.isSuccess && response.data) {
            this.setAuthData(response.data);
            // Navigation will be handled by the component/AuthService
          }
          observer.next(response);
          observer.complete();
        },
        error: (error) => {
          observer.error(error);
        },
      });
    });
  }

  logout(): void {
    this.removeFromStorage(this.AUTH_TOKEN_KEY);
    this.removeFromStorage(this.USER_DATA_KEY);
    this.removeFromStorage(this.EXPIRY_TIME_KEY);

    this.currentUserSubject.next(null);
    this.tokenSubject.next(null);

    if (this.logoutTimer) {
      clearTimeout(this.logoutTimer);
      this.logoutTimer = null;
    }

    this.router.navigate(['/login']);
  }

  private loadStoredAuthData(): void {
    if (!this.isBrowser()) {
      return;
    }

    const token = this.getFromStorage(this.AUTH_TOKEN_KEY);
    const userJson = this.getFromStorage(this.USER_DATA_KEY);
    const expiryStr = this.getFromStorage(this.EXPIRY_TIME_KEY);
    const expTime = expiryStr ? parseInt(expiryStr, 10) : null;

    if (token && userJson && expTime && Date.now() < expTime) {
      try {
        const user: UserData = JSON.parse(userJson);
        this.currentUserSubject.next(user);
        this.tokenSubject.next(token);

        const timeout = expTime - Date.now();
        if (timeout > 0) {
          this.logoutTimer = setTimeout(() => {
            if (this.isBrowser()) {
              alert('Your session has expired. Please log in again.');
            }
            this.logout();
          }, timeout);
        } else {
          this.logout();
        }

        console.log('Auth data loaded successfully from localStorage');
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        this.logout();
      }
    } else if (token && this.isTokenExpired(token)) {
      this.logout();
    }
  }

  private startAutoLogout(token: string): void {
    if (this.logoutTimer) {
      clearTimeout(this.logoutTimer);
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expTime = payload.exp * 1000;
      const currentTime = Date.now();
      const timeout = expTime - currentTime;

      if (timeout > 0) {
        this.logoutTimer = setTimeout(() => {
          if (this.isBrowser()) {
            alert('Your session has expired. Please log in again.');
          }
          this.logout();
        }, timeout);
      } else {
        this.logout();
      }
    } catch (error) {
      console.error('Failed to decode token for auto logout:', error);
      this.logout();
    }
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expTime = payload.exp * 1000;
      return Date.now() >= expTime;
    } catch (error) {
      console.error('Failed to decode token expiration:', error);
      return true;
    }
  }

  getCurrentToken(): string | null {
    return this.tokenSubject.value;
  }

  getCurrentUser(): UserData | null {
    return this.currentUserSubject.value;
  }

  getCurrentUserRole(): string | null {
    const user = this.currentUserSubject.value;
    return user ? user.role : null;
  }

  isAdmin(): boolean {
    return this.getCurrentUserRole()?.toLowerCase() === 'admin';
  }

  isManager(): boolean {
    return this.getCurrentUserRole()?.toLowerCase() === 'manager';
  }

  isUser(): boolean {
    return this.getCurrentUserRole()?.toLowerCase() === 'user';
  }
}