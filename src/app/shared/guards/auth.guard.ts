// auth.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['']);
      return false;
    }

    const requiredRole = route.data?.['role'];
    const currentUser = this.authService.getCurrentUser();

    if (requiredRole === 'admin' && currentUser?.role !== 'admin') {
      this.router.navigate(['/Home']);
      return false;
    }

    return true;
  }
}