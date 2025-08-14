import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RegisterService } from '../../Services/register.service';
import { RegisterReq } from '../../Models/register';
import { Role } from '../../Models/role';

@Component({
  selector: 'app-add-user',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './add-user.component.html',
  styleUrls: ['./add-user.component.css']
})
export class AddUserComponent implements OnInit {
  adduserForm!: FormGroup;
  users: any[] = [];
  roles: Role[] = [];
  isLoading: boolean = false;

  constructor(
    private fb: FormBuilder,
    private registerService: RegisterService
  ) {}

  ngOnInit(): void {
    this.adduserForm = this.fb.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      roleId: ['', Validators.required],
      phoneNo: ['', Validators.required],
      date: [this.getTodayDate()],
    });

    this.loadRoles();
    this.loadUsers();
  }

  getTodayDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  loadRoles(): void {
    this.registerService.getRoles().subscribe({
      next: (response) => {
        this.roles = response.data;
      },
      error: (err) => {
        console.error('Error loading roles', err);
      }
    });
  }

  loadUsers(): void {
    this.isLoading = true;
    this.registerService.getUsers().subscribe({
      next: (response) => {
        // Handle both array response and object with data property
        this.users = Array.isArray(response) ? response : response.data || [];
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading users', err);
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.adduserForm.invalid) return;

    const formValues = this.adduserForm.getRawValue();
    const nameParts = formValues.fullName.split(' ');

    const payload: RegisterReq = {
      userName: formValues.email,
      firstName: nameParts[0] || '',
      lastName: nameParts[1] || '',
      phoneNo: formValues.phoneNo,
      email: formValues.email,
      roleId: +formValues.roleId,
      password: formValues.password,
      confPassword: formValues.password
    };

    this.registerService.registerUser(payload).subscribe({
      next: () => {
        // Reload users from API after successful registration
        this.loadUsers();
        this.adduserForm.reset({ date: this.getTodayDate() });
        console.log('User registered successfully');
      },
      error: (err) => {
        console.error('User registration failed:', err);
      }
    });
  }
}