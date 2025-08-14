import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
  ReactiveFormsModule,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  ProfileService,
  
  PasswordChangeRequest,
  PasswordChangeResponse,
} from '../../Services/profile.service';
import { LoginService, UserData } from '../../Services/login.service';

import { AuthService, User } from '../../shared/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css'],
})
export class ProfileComponent implements OnInit, OnDestroy {
  userInfoForm!: FormGroup;
  passwordForm!: FormGroup;

  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  formVisible = false;

  message = '';
  messageType: 'success' | 'error' | 'info' = 'info';
  isLoading = true;
  isSubmitting = false;

  userData: User = {
    id: '',
    username: '',
    role: 'user',
    email: '',
  };

  private subscription = new Subscription();

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private loginService: LoginService,
    private authService: AuthService
  ) {
    this.initializeForm();
  }

  ngOnInit(): void {
  const currentUser = this.authService.getCurrentUser();
  
  if (currentUser) {
    this.userData = currentUser;

    this.userInfoForm.patchValue({
      userName: currentUser.username,
      email: currentUser.email,
      role: currentUser.role
    });
  } else {
    console.warn('No user found in AuthService.');
  }

  // Optionally still call API to refresh details
  this.loadUserData();
}


  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  private initializeForm(): void {
    this.userInfoForm = this.fb.group({
      userName: [{ value: '', disabled: true }],
      email: [{ value: '', disabled: true }],
      role: [{ value: '', disabled: true }],
    });

    // Password change form
    this.passwordForm = this.fb.group(
      {
        currentPassword: ['', [Validators.required]],
        newPassword: ['', [Validators.required, this.passwordValidator]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: this.passwordMatchValidator }
    );
  }

  private loadUserData(): void {
  this.isLoading = true;

  const userSub = this.profileService.loadUserProfile().subscribe({
    next: (user: User) => {
      if (user && user.id && user.username !== 'Mock User') {
        this.userData = user;

        this.userInfoForm.patchValue({
          userName: user.username,
          email: user.email || '',
          role: user.role || '',
        });

        this.authService.setCurrentUser(user);
      } else {
        console.warn('Received invalid or mock user data:', user);
        this.userInfoForm.reset();
      }

      this.isLoading = false;
    },
    error: (error) => {
      console.error('Error loading user profile:', error);
      this.isLoading = false;
      this.showMessage('Error loading user profile.', 'error');
    },
  });

  this.subscription.add(userSub);
}


  passwordValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.value;
    if (!password) return null;

    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    const hasMinLength = password.length >= 8;

    const valid =
      hasUpper && hasLower && hasNumber && hasSpecial && hasMinLength;

    return valid
      ? null
      : {
          passwordRequirements: {
            hasUpper,
            hasLower,
            hasNumber,
            hasSpecial,
            hasMinLength,
          },
        };
  }

  passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const newPassword = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    return newPassword && confirmPassword && newPassword !== confirmPassword
      ? { passwordMismatch: true }
      : null;
  }

  togglePasswordVisibility(field: 'current' | 'new' | 'confirm'): void {
    if (field === 'current')
      this.showCurrentPassword = !this.showCurrentPassword;
    if (field === 'new') this.showNewPassword = !this.showNewPassword;
    if (field === 'confirm')
      this.showConfirmPassword = !this.showConfirmPassword;
  }

  // onSubmit(): void {
  //   if (!this.userData.id) {
  //     this.showMessage('User ID is missing. Cannot change password.', 'error');
  //     return;
  //   }

  //   if (this.passwordForm.valid && !this.isSubmitting) {
  //     this.isSubmitting = true;

  //     const passwordData: PasswordChangeRequest = {
  //       currentPassword: this.passwordForm.get('currentPassword')?.value,
  //       newPassword: this.passwordForm.get('newPassword')?.value,
  //       confirmPassword: this.passwordForm.get('confirmPassword')?.value,
  //     };

  //     const changePasswordSub = this.profileService
  //       .changePassword(this.userData.id, passwordData)
  //       .subscribe({
  //         next: (response: PasswordChangeResponse) => {
  //           this.isSubmitting = false;
  //           if (response.success) {
  //             this.showMessage(
  //               response.message || 'Password changed successfully!',
  //               'success'
  //             );
  //             this.passwordForm.reset();
  //             this.resetPasswordVisibility();
  //             setTimeout(() => this.clearMessage(), 5000);
  //           } else {
  //             this.showMessage(
  //               response.message || 'Failed to change password.',
  //               'error'
  //             );
  //           }
  //         },
  //         error: (error) => {
  //           this.isSubmitting = false;
  //           console.error('Password change error:', error);
  //           this.showMessage(
  //             'An error occurred while changing password.',
  //             'error'
  //           );
  //           setTimeout(() => this.clearMessage(), 10000);
  //         },
  //       });

  //     this.subscription.add(changePasswordSub);
  //   } else {
  //     this.showMessage('Please fix the errors below.', 'error');
  //     this.markFormGroupTouched();
  //   }
  // }

  onSubmit(): void {
  if (!this.userData.id) {
    this.showMessage('User ID is missing. Cannot change password.', 'error');
    return;
  }

  if (this.passwordForm.valid && !this.isSubmitting) {
    this.isSubmitting = true;

    const currentPassword = this.passwordForm.get('currentPassword')?.value;
    const newPassword = this.passwordForm.get('newPassword')?.value;


    const changePasswordSub = this.profileService
      .resetPassword(this.userData.id, currentPassword, newPassword)
      .subscribe({
        next: (response: PasswordChangeResponse) => {
          this.isSubmitting = false;
          if (response.success) {
            this.showMessage(
              response.message || 'Password changed successfully!',
              'success'
            );
            this.passwordForm.reset();
            this.resetPasswordVisibility();
            setTimeout(() => this.clearMessage(), 5000);
          } else {
            this.showMessage(
              response.message || 'Failed to change password.',
              'error'
            );
          }
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Password change error:', error);
          this.showMessage(
            'An error occurred while changing password.',
            'error'
          );
          setTimeout(() => this.clearMessage(), 10000);
        },
      });

    this.subscription.add(changePasswordSub);
  } else {
    this.showMessage('Please fix the errors below.', 'error');
    this.markFormGroupTouched();
  }
}


  getPasswordRequirements(): any {
    return (
      this.passwordForm.get('newPassword')?.errors?.['passwordRequirements'] ||
      null
    );
  }

  private showMessage(
    message: string,
    type: 'success' | 'error' | 'info'
  ): void {
    this.message = message;
    this.messageType = type;
  }

  private clearMessage(): void {
    this.message = '';
  }

  private resetPasswordVisibility(): void {
    this.showCurrentPassword = false;
    this.showNewPassword = false;
    this.showConfirmPassword = false;
  }

  private markFormGroupTouched(): void {
    Object.keys(this.passwordForm.controls).forEach((key) => {
      this.passwordForm.get(key)?.markAsTouched();
    });
  }

  get isFormValid(): boolean {
    return this.passwordForm.valid;
  }

  get isButtonDisabled(): boolean {
    return !this.isFormValid || this.isSubmitting;
  }
}
