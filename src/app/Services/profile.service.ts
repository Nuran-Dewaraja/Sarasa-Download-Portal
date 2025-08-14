import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { User } from '../shared/services/auth.service';

// export interface User {
//   userId: string;
//   userName: string;
//   role: string;
//   email: string;
//   department?: string;
// }

export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface PasswordChangeResponse {
  success: boolean;
  message: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly baseUrl = 'https://localhost:7064/api';
  private userSubject = new BehaviorSubject<User | null>(null);
  public user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadUserFromStorage();
  }

  private getHttpOptions() {
    const token = this.getAuthToken();
    return {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      }),
    };
  }

  getCurrentUser(): Observable<User> {
    return this.http
      .get<User>(`${this.baseUrl}/auth/users`, this.getHttpOptions())
      .pipe(
        catchError((error) => {
          console.error('Error fetching user profile:', error);
          return of(this.getMockUser());
        })
      );
  }

  // changePassword(
  //   userId: string,
  //   passwordData: PasswordChangeRequest
  // ): Observable<PasswordChangeResponse> {
  //   return this.http
  //     .post<PasswordChangeResponse>(
  //       `${this.baseUrl}/auth/resetpassword/${userId}`,
  //       passwordData,
  //       this.getHttpOptions()
  //     )
  //     .pipe(
  //       catchError((error) => {
  //         console.error('Password change error:', error);
  //         return of({
  //           success: false,
  //           message: 'Failed to change password. Please try again.',
  //         });
  //       })
  //     );
  // }

  resetPassword(userId: string | number, currentPassword: string, newPassword: string) {
  return this.http.post<PasswordChangeResponse>(
    `/api/auth/resetpassword/${userId}?CurrentPassword=${encodeURIComponent(currentPassword)}`,
    JSON.stringify(newPassword),
    { headers: { 'Content-Type': 'application/json' } }
  );
}


  // setUser(user: User): void {
  //   this.userSubject.next(user);
  //   this.saveUserToStorage(user);
  // }

  setUser(user: User): void {
    if (!user || !user.id || user.username === 'Mock User') {
      console.warn('Attempted to set invalid or mock user:', user);
      return;
    }

    this.userSubject.next(user);
    this.saveUserToStorage(user);
  }

  private loadUserFromStorage(): void {
    try {
      const userData = localStorage.getItem('currentUser');
      if (userData) {
        const user = JSON.parse(userData);
        this.userSubject.next(user);
      } else {
        this.userSubject.next(this.getMockUser());
      }
    } catch (error) {
      console.error('Error loading user from storage:', error);
      this.userSubject.next(this.getMockUser());
    }
  }

  private saveUserToStorage(user: User): void {
    try {
      localStorage.setItem('currentUser', JSON.stringify(user));
    } catch (error) {
      console.error('Error saving user to storage:', error);
    }
  }

  clearUser(): void {
    this.userSubject.next(null);
    localStorage.removeItem('currentUser');
  }

  loadUserProfile(): Observable<User> {
    return this.getCurrentUser().pipe(
      tap((user) => this.setUser(user)),
      catchError((error) => {
        console.error('Error loading user profile:', error);
        return of(this.getCurrentUserSync());
      })
    );
  }

  getCurrentUserSync(): User {
    const currentUser = this.userSubject.value;
    return currentUser ? currentUser : this.getMockUser();
  }

  private getAuthToken(): string {
    try {
      return localStorage.getItem('authToken') || '';
    } catch (error) {
      console.error('Error getting auth token:', error);
      return '';
    }
  }

  private getMockUser(): User {
    return {
      id: '1',
      username: 'Mock User',
      role: 'user',
      email: 'mockuser@example.com',
    };
  }
}
