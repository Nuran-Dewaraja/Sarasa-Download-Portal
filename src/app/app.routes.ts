// app.routes.ts - Updated route configuration
import { Routes } from "@angular/router";
import { LoginComponent } from "./User/login/login.component";
import { HomeComponent } from "./Admin/home/home.component";
import { AddUserComponent } from "./Admin/add-user/add-user.component";
import { DatabaseAndTscComponent } from "./Admin/database-and-tsc/database-and-tsc.component";
import { DownloadPageComponent } from "./User/download-page/download-page.component";
import { ProfileComponent } from "./User/profile/profile.component";
import { AuthGuard } from "./shared/guards/auth.guard";
import { AdminGuard } from "./shared/guards/admin.guard";

export const routes: Routes = [
  {
    path: '', 
    component: LoginComponent
  },
  {
    path: 'login', 
    component: LoginComponent
  },
  // Admin/Manager Dashboard
  {
    path: 'Home', 
    component: HomeComponent,
    canActivate: [AuthGuard] 
  },
  {
    path: 'manager-dashboard', 
    component: HomeComponent,
    canActivate: [AdminGuard] // Only admin/manager can access
  },
  // User Dashboard (Download Page)
  {
    path: 'Home', 
    component: HomeComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'download', 
    component: DownloadPageComponent,
    canActivate: [AuthGuard]
  },
  // Admin-only routes
  {
    path: 'addUser', 
    component: AddUserComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'upload', 
    component: DatabaseAndTscComponent,
    canActivate: [AdminGuard]
  },
  {
    path: 'profile', 
    component: ProfileComponent,
    canActivate: [AuthGuard] // All logged-in users can access profile
  },
  // Default fallback
  {
    path: 'Home',
    redirectTo: '/download',
    pathMatch: 'full'
  },
  { 
    path: '**', 
    redirectTo: '' 
  }
];