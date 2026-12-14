import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService, User, UserRole } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

type UserFilter = 'all' | 'admin' | 'user' | 'disabled';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface PaginatedUsersResponse extends ApiResponse<User[]> {
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './Users.component.html',
  styleUrl: './Users.component.css',
})
export class UsersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  private readonly usersUrl = `${environment.apiUrl}/users`;

  readonly currentUser = this.authService.currentUser;

  users: User[] = [];
  loading = false;
  saving = false;
  error = '';
  notice = '';
  query = '';
  filter: UserFilter = 'all';
  showForm = false;
  name = '';
  email = '';
  password = '';
  role: UserRole = 'user';
  formError = '';
  private updatingUserIds = new Set<number>();

  ngOnInit(): void {
    this.loadUsers();
  }

  get filteredUsers(): User[] {
    const search = this.query.trim().toLowerCase();

    return this.users.filter((user) => {
      const matchesSearch =
        !search ||
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);
      const matchesFilter =
        this.filter === 'all' ||
        (this.filter === 'admin' && user.role === 'admin') ||
        (this.filter === 'user' && user.role === 'user') ||
        (this.filter === 'disabled' && !user.isActive);

      return matchesSearch && matchesFilter;
    });
  }

  get activeAdminCount(): number {
    return this.users.filter(
      (user) => user.role === 'admin' && user.isActive
    ).length;
  }

  get disabledCount(): number {
    return this.users.filter((user) => !user.isActive).length;
  }

  loadUsers(): void {
    this.loading = true;
    this.error = '';
    this.notice = '';

    this.http
      .get<PaginatedUsersResponse>(`${this.usersUrl}?limit=100`)
      .subscribe({
        next: (response) => {
          this.users = response.data;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: (error: HttpErrorResponse) => {
          this.error = this.getErrorMessage(
            error,
            'Could not load users. Please try again.'
          );
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    this.formError = '';
    if (!this.showForm) {
      this.resetForm();
    }
  }

  createUser(): void {
    const name = this.name.trim();
    const email = this.email.trim();
    if (name.length < 2) {
      this.formError = 'Name must be at least 2 characters.';
      return;
    }

    this.saving = true;
    this.formError = '';

    this.http
      .post<ApiResponse<User>>(this.usersUrl, {
        name,
        email,
        password: this.password,
        role: this.role,
      })
      .subscribe({
        next: (response) => {
          this.users = [response.data, ...this.users];
          this.showForm = false;
          this.saving = false;
          this.notice = 'User added successfully.';
          this.resetForm();
        },
        error: (error: HttpErrorResponse) => {
          this.formError = this.getErrorMessage(
            error,
            'Could not add user. Please try again.'
          );
          this.saving = false;
        },
      });
  }

  changeRole(user: User, role: UserRole): void {
    if (role !== user.role) {
      this.updateUser(user, { role }, 'User role updated.');
    }
  }

  toggleActive(user: User): void {
    this.updateUser(
      user,
      { isActive: !user.isActive },
      user.isActive ? 'User disabled.' : 'User enabled.'
    );
  }

  deleteUser(user: User): void {
    const confirmed = window.confirm(
      `Permanently delete ${user.name}? Their tasks will also be deleted. This cannot be undone.`
    );
    if (!confirmed) {
      return;
    }

    this.error = '';
    this.notice = '';
    this.updatingUserIds = new Set(this.updatingUserIds).add(user.id);

    this.http.delete<void>(`${this.usersUrl}/${user.id}`).subscribe({
      next: () => {
        this.users = this.users.filter((item) => item.id !== user.id);
        this.notice = `${user.name} and their tasks were deleted.`;
        this.removeUpdatingUser(user.id);
      },
      error: (error: HttpErrorResponse) => {
        this.error = this.getErrorMessage(
          error,
          'Could not delete user. Please try again.'
        );
        this.removeUpdatingUser(user.id);
      },
    });
  }

  isUpdating(userId: number): boolean {
    return this.updatingUserIds.has(userId);
  }

  isCurrentUser(user: User): boolean {
    return user.id === this.currentUser()?.id;
  }

  logout(): void {
    this.authService.logout();
  }

  private updateUser(
    user: User,
    changes: Partial<Pick<User, 'role' | 'isActive'>>,
    successMessage: string
  ): void {
    this.error = '';
    this.notice = '';
    this.updatingUserIds = new Set(this.updatingUserIds).add(user.id);

    this.http
      .put<ApiResponse<User>>(`${this.usersUrl}/${user.id}`, changes)
      .subscribe({
        next: (response) => {
          this.users = this.users.map((item) =>
            item.id === response.data.id ? response.data : item
          );
          this.notice = successMessage;
          this.removeUpdatingUser(user.id);
        },
        error: (error: HttpErrorResponse) => {
          this.error = this.getErrorMessage(
            error,
            'Could not update user. Please try again.'
          );
          this.removeUpdatingUser(user.id);
        },
      });
  }

  private removeUpdatingUser(userId: number): void {
    const updatingIds = new Set(this.updatingUserIds);
    updatingIds.delete(userId);
    this.updatingUserIds = updatingIds;
  }

  private resetForm(): void {
    this.name = '';
    this.email = '';
    this.password = '';
    this.role = 'user';
    this.formError = '';
  }

  private getErrorMessage(
    error: HttpErrorResponse,
    fallback: string
  ): string {
    return error.error?.error?.message || error.error?.message || fallback;
  }
}
