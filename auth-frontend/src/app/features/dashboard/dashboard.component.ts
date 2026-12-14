import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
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
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly adminOverviewUrl = `${environment.apiUrl}/users/overview`;
  private readonly tasksUrl = `${environment.apiUrl}/tasks`;

  readonly currentUser = this.authService.currentUser;
  readonly isLoggedIn = this.authService.isLoggedIn;

  adminOverview: AdminOverview | null = null;
  adminOverviewLoading = false;
  adminOverviewError = '';
  totalTasks = 0;
  pendingTasks = 0;
  disabledTasks = 0;
  doneTasks = 0;

  ngOnInit(): void {
    if (this.currentUser()?.role === 'admin') {
      this.loadAdminOverview();
      this.loadTaskOverview();
    }
  }

  loadTaskOverview(): void {
    interface TaskOverviewItem {
      status: 'pending' | 'done';
      isActive: boolean;
    }

    interface TaskOverviewResponse {
      success: boolean;
      data: TaskOverviewItem[];
    }

    this.http.get<TaskOverviewResponse>(`${this.tasksUrl}?_=${Date.now()}`).subscribe({
      next: (response) => {
        const tasks = response.data;
        this.totalTasks = tasks.length;
        this.pendingTasks = tasks.filter(
          (task) => task.isActive && task.status === 'pending'
        ).length;
        this.doneTasks = tasks.filter(
          (task) => task.isActive && task.status === 'done'
        ).length;
        this.disabledTasks = tasks.filter((task) => !task.isActive).length;
        this.cdr.detectChanges();
      },
    });
  }

  loadAdminOverview(): void {
    this.adminOverviewLoading = true;
    this.adminOverviewError = '';

    this.http.get<ApiResponse<AdminOverview>>(`${this.adminOverviewUrl}?_=${Date.now()}`).subscribe({
      next: (response) => {
        this.adminOverview = response.data;
        this.adminOverviewLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        this.adminOverviewError =
          error.error?.error?.message ||
          error.error?.message ||
          'Could not load admin overview. Please try again.';
        this.adminOverviewLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
