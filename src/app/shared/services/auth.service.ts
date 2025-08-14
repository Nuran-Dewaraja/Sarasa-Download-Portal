// Updated auth.service.ts - Integrated with existing LoginService
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { LoginService } from '../../Services/login.service';

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'user' | 'manager';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private loginService: LoginService) {
    // Check if user is already logged in
    this.initializeUser();
  }

  private initializeUser(): void {
    if (this.loginService.isLoggedIn()) {
      // Get user data from your existing service
      const userData = this.getUserFromStorage();
      if (userData) {
        this.currentUserSubject.next(userData);
      } else {
        // If no userData but loginService says logged in, try to get from loginService
        const existingUser = this.loginService.getCurrentUser();
        if (existingUser) {
          this.setCurrentUser(existingUser);
        }
      }
    }
  }

  private getUserFromStorage(): User | null {
    try {
      const userData = localStorage.getItem('userData') || sessionStorage.getItem('userData');
      return userData ? JSON.parse(userData) : null;
    } catch {
      return null;
    }
  }

  setCurrentUser(userData: any): void {
    // Transform your API response to our User interface
    const user: User = {
      id: userData.userId?.toString() || userData.id?.toString() || '1',
      username: userData.userName || userData.username || userData.email?.split('@')[0] || 'User',
      email: userData.email || userData.userNameOrEmail || '',
      role: this.determineUserRole(userData)
    };
    
    this.currentUserSubject.next(user);
    localStorage.setItem('userData', JSON.stringify(user));
  }

  private determineUserRole(userData: any): 'admin' | 'user' | 'manager' {
    const role = userData.role?.toLowerCase() || '';
    
    // Check for admin role
    if (role === 'admin' || userData.isAdmin) {
      return 'admin';
    }
    
    // Check for manager role
    if (role === 'manager') {
      return 'manager';
    }
    
    // Check by email domain for admin privileges
    const email = userData.email || userData.userNameOrEmail || '';
    if (email.includes('admin') || email.endsWith('@admin.com')) {
      return 'admin';
    }
    
    // Default to user
    return 'user';
  }

  refreshPage1(): void {
    window.location.reload();
  }

  logout(): void {
    this.currentUserSubject.next(null);
    this.loginService.logout(); 
    localStorage.removeItem('userData');
    sessionStorage.removeItem('userData');
    this.refreshPage1();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return this.loginService.isLoggedIn() && this.currentUserSubject.value !== null;
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'admin';
  }

  isManager(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'manager';
  }

  isUser(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'user';
  }

  // Helper method to check if user has admin or manager privileges
  hasAdminPrivileges(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'admin' || user?.role === 'manager';
  }
}