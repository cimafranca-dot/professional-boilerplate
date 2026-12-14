import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

type TaskStatus = 'pending' | 'done';
type TaskPriority = 'low' | 'medium' | 'high';
type StatusFilter = 'all' | TaskStatus;
type StateFilter = 'all' | 'active' | 'disabled';

interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  isActive: boolean;
  createdAt: string;
  user: {
    id: number;
    name: string;
  };
}

interface TaskUpdateChanges {
  status?: TaskStatus;
  isActive?: boolean;
  assignedUserId?: number;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface AssignableUser {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
}

interface PaginatedUsersResponse extends ApiResponse<AssignableUser[]> {
  meta: unknown;
}

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.css',
})
export class TasksComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly tasksUrl = `${environment.apiUrl}/tasks`;
  private readonly usersUrl = `${environment.apiUrl}/users`;

  readonly currentUser = this.authService.currentUser;

  tasks: Task[] = [];
  availableUsers: AssignableUser[] = [];
  loading = false;
  saving = false;
  error = '';
  notice = '';
  summary = '';
  searchTerm = '';
  statusFilter: StatusFilter = 'all';
  stateFilter: StateFilter = 'all';
  priorityFilter: 'all' | TaskPriority = 'all';
  userFilter = 'all';

  showForm = false;
  newTitle = '';
  newDescription = '';
  newPriority: TaskPriority = 'medium';
  newDueDate = '';
  newAssignedUserId: number | 'own' = 'own';
  formError = '';

  private updatingTaskIds = new Set<number>();

  ngOnInit(): void {
    this.loadTasks();
    if (this.currentUser()?.role === 'admin') {
      this.loadAssignableUsers();
    }
  }

  loadAssignableUsers(): void {
    this.http
      .get<PaginatedUsersResponse>(`${this.usersUrl}?limit=100`)
      .subscribe({
        next: (response) => {
          this.availableUsers = response.data.filter((user) => user.isActive);
        },
      });
  }

  get filteredTasks(): Task[] {
    const query = this.searchTerm.trim().toLowerCase();

    return this.tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description ?? '').toLowerCase().includes(query);
      const matchesStatus =
        this.statusFilter === 'all' || task.status === this.statusFilter;
      const matchesState =
        this.stateFilter === 'all' ||
        (this.stateFilter === 'active' && task.isActive) ||
        (this.stateFilter === 'disabled' && !task.isActive);
      const matchesPriority =
        this.priorityFilter === 'all' ||
        task.priority === this.priorityFilter;
      const matchesOwner =
        this.userFilter === 'all' || String(task.user.id) === this.userFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesState &&
        matchesPriority &&
        matchesOwner
      );
    });
  }

  get users(): Array<{ id: number; name: string }> {
    const owners = new Map<number, string>();
    for (const task of this.tasks) {
      owners.set(task.user.id, task.user.name);
    }

    return Array.from(owners, ([id, name]) => ({ id, name }));
  }

  get pendingCount(): number {
    return this.tasks.filter(
      (task) => task.isActive && task.status === 'pending'
    ).length;
  }

  get total(): number {
    return this.tasks.length;
  }

  get doneCount(): number {
    return this.tasks.filter(
      (task) => task.isActive && task.status === 'done'
    ).length;
  }

  get disabledCount(): number {
    return this.tasks.filter((task) => !task.isActive).length;
  }

  loadTasks(): void {
    this.loading = true;
    this.error = '';
    this.notice = '';

    this.http.get<ApiResponse<Task[]>>(this.tasksUrl).subscribe({
      next: (response) => {
        this.tasks = response.data;
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.error = this.getErrorMessage(
          error,
          'Could not load tasks. Please try again.'
        );
        this.loading = false;
      },
    });
  }

  toggleForm(): void {
    this.showForm = !this.showForm;
    this.formError = '';
    this.notice = '';
    if (!this.showForm) {
      this.resetForm();
    }
  }

  createTask(): void {
    const title = this.newTitle.trim();
    if (!title) {
      this.formError = 'Enter a task title before creating the task.';
      return;
    }

    this.saving = true;
    this.formError = '';
    this.error = '';

    this.http
      .post<ApiResponse<Task>>(this.tasksUrl, {
        title,
        description: this.newDescription.trim(),
        priority: this.newPriority,
        dueDate: this.newDueDate || null,
        ...(this.newAssignedUserId !== 'own'
          ? { assignedUserId: Number(this.newAssignedUserId) }
          : {}),
      })
      .subscribe({
        next: (response) => {
          this.tasks = [response.data, ...this.tasks];
          this.saving = false;
          this.showForm = false;
          this.notice = 'Task created successfully.';
          this.resetForm();
        },
        error: (error: HttpErrorResponse) => {
          this.formError = this.getErrorMessage(
            error,
            'Could not create the task. Please try again.'
          );
          this.saving = false;
        },
      });
  }

  toggleStatus(task: Task): void {
    if (!task.isActive) {
      return;
    }

    const status: TaskStatus = task.status === 'done' ? 'pending' : 'done';
    this.updateTask(task, { status }, 'Task status updated.');
  }

  toggleTaskState(task: Task): void {
    this.updateTask(
      task,
      { isActive: !task.isActive },
      task.isActive ? 'Task disabled.' : 'Task restored.'
    );
  }

  reassignTask(task: Task, assignedUserId: number): void {
    if (!assignedUserId || assignedUserId === task.user.id) {
      return;
    }
    this.updateTask(
      task,
      { assignedUserId },
      'Task assigned successfully.'
    );
  }

  deleteTask(task: Task): void {
    if (!window.confirm(`Delete "${task.title}" permanently?`)) {
      return;
    }

    this.error = '';
    this.notice = '';
    this.updatingTaskIds = new Set(this.updatingTaskIds).add(task.id);

    this.http.delete<void>(`${this.tasksUrl}/${task.id}`).subscribe({
      next: () => {
        this.tasks = this.tasks.filter((item) => item.id !== task.id);
        this.notice = 'Task deleted.';
        this.removeUpdatingTask(task.id);
      },
      error: (error: HttpErrorResponse) => {
        this.error = this.getErrorMessage(
          error,
          'Could not delete the task. Please try again.'
        );
        this.removeUpdatingTask(task.id);
      },
    });
  }

  isUpdating(taskId: number): boolean {
    return this.updatingTaskIds.has(taskId);
  }

  summarize(): void {
    const activeTasks = this.tasks.filter((task) => task.isActive);
    const pending = activeTasks.filter((task) => task.status === 'pending');
    const highPriority = pending.filter((task) => task.priority === 'high');
    const overdue = pending.filter(
      (task) => task.dueDate && new Date(task.dueDate).getTime() < Date.now()
    );

    this.summary = `You have ${pending.length} active pending ${
      pending.length === 1 ? 'task' : 'tasks'
    } and ${activeTasks.filter((task) => task.status === 'done').length} completed. ${
      highPriority.length
    } pending ${
      highPriority.length === 1 ? 'task is' : 'tasks are'
    } high priority; ${overdue.length} ${
      overdue.length === 1 ? 'is' : 'are'
    } past due.`;
  }

  logout(): void {
    this.authService.logout();
  }

  private updateTask(
    task: Task,
    changes: TaskUpdateChanges,
    successMessage: string
  ): void {
    this.error = '';
    this.notice = '';
    this.updatingTaskIds = new Set(this.updatingTaskIds).add(task.id);

    this.http
      .patch<ApiResponse<Task>>(`${this.tasksUrl}/${task.id}`, changes)
      .subscribe({
        next: (response) => {
          this.tasks = this.tasks.map((item) =>
            item.id === response.data.id ? response.data : item
          );
          this.notice = successMessage;
          this.removeUpdatingTask(task.id);
        },
        error: (error: HttpErrorResponse) => {
          this.error = this.getErrorMessage(
            error,
            'Could not update the task. Please try again.'
          );
          this.removeUpdatingTask(task.id);
        },
      });
  }

  private removeUpdatingTask(taskId: number): void {
    const updatedIds = new Set(this.updatingTaskIds);
    updatedIds.delete(taskId);
    this.updatingTaskIds = updatedIds;
  }

  private resetForm(): void {
    this.newTitle = '';
    this.newDescription = '';
    this.newPriority = 'medium';
    this.newDueDate = '';
    this.newAssignedUserId = 'own';
    this.formError = '';
  }

  private getErrorMessage(
    error: HttpErrorResponse,
    fallback: string
  ): string {
    return error.error?.error?.message || error.error?.message || fallback;
  }
}
