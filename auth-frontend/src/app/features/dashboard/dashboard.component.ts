import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

interface AdminOverviewUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  isActive: boolean;
  createdAt: string;
}

interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  disabledUsers: number;
  activeAdmins: number;
  recentUsers: AdminOverviewUser[];
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly http = inject(HttpClient);
  private readonly adminOverviewUrl = `${environment.apiUrl}/users/overview`;

  readonly currentUser = this.authService.currentUser;
  readonly isLoggedIn = this.authService.isLoggedIn;

  adminOverview: AdminOverview | null = null;
  adminOverviewLoading = false;
  adminOverviewError = '';

  ngOnInit(): void {
    if (this.currentUser()?.role === 'admin') {
      this.loadAdminOverview();
    }
  }

  loadAdminOverview(): void {
    this.adminOverviewLoading = true;
    this.adminOverviewError = '';

    this.http.get<ApiResponse<AdminOverview>>(this.adminOverviewUrl).subscribe({
      next: (response) => {
        this.adminOverview = response.data;
        this.adminOverviewLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.adminOverviewError =
          error.error?.error?.message ||
          error.error?.message ||
          'Could not load admin overview. Please try again.';
        this.adminOverviewLoading = false;
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
