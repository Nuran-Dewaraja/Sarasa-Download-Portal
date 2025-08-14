// Updated login.component.ts - Integrated with AuthService
import { Component, OnInit, OnDestroy } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
import { LoginService } from '../../Services/login.service';
import { AuthService } from '../../shared/services/auth.service';
import { Subscription } from 'rxjs';
import { LoginReq } from '../../Models/login';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, HttpClientModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent implements OnInit, OnDestroy {
  loginForm!: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  private subscription = new Subscription();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private loginService: LoginService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Always initialize the form first
    this.initializeForm();
    
    // Then check if already logged in using AuthService
    if (this.authService.isLoggedIn()) {
      const currentUser = this.authService.getCurrentUser();
      if (currentUser) {
        this.navigateBasedOnRole(currentUser.role);
        return;
      }
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private initializeForm(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  private navigateBasedOnRole(role: string): void {
    const normalizedRole = role.toLowerCase();
    
    switch (normalizedRole) {
      case 'admin':
        this.router.navigate(['/Home']);
        break;
      case 'manager':
        this.router.navigate(['/Home']); // Treating manager as admin for now
        break;
      case 'user':
        this.router.navigate(['/download']);
        break;
      default:
        this.router.navigate(['/download']);
    }
  }

  isFieldInvalid(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  getFieldError(field: string): string {
    const control = this.loginForm.get(field);
    if (!control || !control.errors) return '';

    if (control.errors['required']) return 'This field is required';
    if (control.errors['email']) return 'Please enter a valid email';
    if (control.errors['minlength']) {
      return `Minimum length is ${control.errors['minlength'].requiredLength}`;
    }
    return '';
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.loginForm.valid && !this.isLoading) {
      this.isLoading = true;

      const loginData: LoginReq = {
        userNameOrEmail: this.loginForm.value.email,
        password: this.loginForm.value.password,
      };

      const sub = this.loginService.login(loginData).subscribe({
        next: (response) => {
          this.isLoading = false;

          if (response.isSuccess && response.data) {
            console.log('Login response:', response);
            this.successMessage = response.message || 'Login successful!';
            
            // Set user data in AuthService
            this.authService.setCurrentUser(response.data);
            
            // Navigate based on role
            setTimeout(() => {
              this.navigateBasedOnRole(response.data!.role);
            }, 100);
          } else {
            this.errorMessage =
              response.message || 'Login failed. Please try again.';
          }
        },
        error: (err) => {
          this.isLoading = false;
          if (err.status === 401) {
            this.errorMessage = 'Invalid credentials. Please try again.';
          } else if (err.status === 0) {
            this.errorMessage =
              'Unable to connect to server. Please check your network.';
          } else {
            this.errorMessage =
              err.error?.message || 'An unexpected error occurred.';
          }
        },
      });

      this.subscription.add(sub);
    }
  }
}