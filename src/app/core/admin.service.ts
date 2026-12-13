import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// Every list page of the admin comes in pages, in the same shape the backend uses.
export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminStats {
  users: number;
  students: number;
  teachers: number;
  suspendedUsers: number;
  courses: number;
  publishedCourses: number;
  hiddenByAdmin: number;
  enrollments: number;
  pendingTransfers: number;
  suspiciousPending: number;
  todayTransfers: number;
  todayAmount: number;
  paidTotal: number;
}

export type TransferStatus = 'PENDING' | 'WAITING_APPROVAL' | 'PAID' | 'FAILED';

export interface AdminTransfer {
  // a course transfer is numbered "12", a book sale "book-12": the two tables number their rows separately
  id: number | string;
  kind: 'course' | 'book';
  status: TransferStatus;
  amount: number;
  expectedAmount: number | null;
  amountMismatch: boolean;
  paymentMethod: string | null;
  transactionId: string | null;
  proofUrl: string | null;
  submittedAt: string | null;
  suspicious: boolean;
  suspiciousReason: string | null;
  reviewedById: number | null;
  reviewedByName: string | null;
  student: { id: number | null; name: string; email: string };
  course: { id: number | null; title: string };
  book: { id: number; title: string } | null;
  teacher: { id: number; name: string };
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: 'student' | 'Instructor' | 'admin' | 'assistant';
  avatar: string | null;
  isVerified: boolean;
  suspended: boolean;
  createdAt: string;
  enrollments: number;
  courses: number;
}

// What the admin gets back after opening a teacher account (or asking for a fresh link).
export interface CreatedTeacher {
  id: number;
  fullName: string;
  phone: string | null;
  email: string | null;
  setupUrl: string;
  setupExpiresAt: string;
}

export interface AdminTeacher {
  id: number;
  fullName: string;
  email: string;
  avatar: string | null;
  suspended: boolean;
  createdAt: string;
  courses: number;
  publishedCourses: number;
  students: number;
  earnings: number;
  pendingTransfers: number;
  assistants: number;
  // the "موثّق" mark an admin grants on the teacher's public page
  verified: boolean;
}

export interface AdminCourse {
  id: number;
  title: string;
  price: number;
  discountPrice: number | null;
  thumbnail: string | null;
  level: string | null;
  isPublished: boolean;
  adminHiddenReason: 'admin' | 'teacher_suspended' | null;
  createdAt: string;
  teacherId: number;
  teacherName: string;
  teacherSuspended: boolean;
  categoryName: string | null;
  students: number;
}

export interface AdminCategory {
  id: number;
  name: string;
  createdAt: string;
  courses: number;
}

export interface AdminReview {
  id: number;
  comment: string;
  rating: number;
  createdAt: string;
  studentId: number | null;
  studentName: string | null;
  courseId: number | null;
  courseTitle: string | null;
}

export interface AdminAssistantLink {
  id: number;
  createdAt: string;
  teacherId: number;
  teacherName: string;
  teacherEmail: string;
  assistantId: number;
  assistantName: string;
  assistantEmail: string;
}

export interface AdminLog {
  id: number;
  action: string;
  targetType: string;
  targetId: number | null;
  details: string | null;
  createdAt: string;
  adminId: number;
  adminName: string | null;
}

type Query = Record<string, string | number | boolean | null | undefined>;

// Turns the filters into a query string and leaves out every empty one.
function params(q: Query): HttpParams {
  let p = new HttpParams();
  for (const [key, value] of Object.entries(q)) {
    if (value !== null && value !== undefined && value !== '' && value !== false) p = p.set(key, String(value));
  }
  return p;
}

// All the calls of the admin area. Every one needs an admin token; the backend checks it.
@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private base = `${API_URL}/admin`;

  stats() {
    return this.http.get<AdminStats>(`${this.base}/stats`);
  }

  transfers(q: Query) {
    return this.http.get<Paged<AdminTransfer> & { totalAmount: number }>(`${this.base}/transfers`, { params: params(q) });
  }
  decideTransfer(id: number | string, status: 'PAID' | 'FAILED') {
    return this.http.patch<{ message: string }>(`${this.base}/transfers/${id}`, { status });
  }

  users(q: Query) {
    return this.http.get<Paged<AdminUser>>(`${this.base}/users`, { params: params(q) });
  }
  setRole(id: number, role: string) {
    return this.http.patch<{ message: string }>(`${this.base}/users/${id}/role`, { role });
  }
  suspend(id: number, suspended: boolean) {
    return this.http.patch<{ message: string; coursesChanged: number }>(`${this.base}/users/${id}/suspend`, { suspended });
  }
  deleteUser(id: number) {
    return this.http.delete<{ message: string }>(`${this.base}/users/${id}`);
  }
  // a new password for a student who cannot reset one himself (no email). The answer carries it once.
  resetUserPassword(id: number) {
    return this.http.patch<{ message: string; password: string }>(`${this.base}/users/${id}/password`, {});
  }

  teachers(q: Query) {
    return this.http.get<Paged<AdminTeacher>>(`${this.base}/teachers`, { params: params(q) });
  }
  verifyTeacher(id: number, verified: boolean) {
    return this.http.patch<{ message: string; verified: boolean }>(`${this.base}/teachers/${id}/verify`, { verified });
  }
  // a teacher account: the teacher sets his own password through the link in the answer
  createTeacher(body: { fullName: string; phone: string; email?: string }) {
    return this.http.post<CreatedTeacher>(`${this.base}/teachers`, body);
  }
  // a fresh one-use link, when the first one expired or never arrived
  teacherSetupLink(id: number) {
    return this.http.post<CreatedTeacher>(`${this.base}/teachers/${id}/setup-link`, {});
  }

  courses(q: Query) {
    return this.http.get<Paged<AdminCourse>>(`${this.base}/courses`, { params: params(q) });
  }
  setCourseHidden(id: number, hidden: boolean) {
    return this.http.patch<{ message: string }>(`${this.base}/courses/${id}/visibility`, { hidden });
  }
  deleteCourse(id: number) {
    return this.http.delete<{ deleted: boolean; hidden: boolean; message: string }>(`${this.base}/courses/${id}`);
  }

  categories() {
    return this.http.get<AdminCategory[]>(`${this.base}/categories`);
  }
  addCategory(name: string) {
    return this.http.post<{ message: string }>(`${this.base}/categories`, { name });
  }
  renameCategory(id: number, name: string) {
    return this.http.patch<{ message: string }>(`${this.base}/categories/${id}`, { name });
  }
  deleteCategory(id: number) {
    return this.http.delete<{ message: string }>(`${this.base}/categories/${id}`);
  }

  reviews(q: Query) {
    return this.http.get<Paged<AdminReview>>(`${this.base}/reviews`, { params: params(q) });
  }
  deleteReview(id: number) {
    return this.http.delete<{ message: string }>(`${this.base}/reviews/${id}`);
  }

  assistants() {
    return this.http.get<AdminAssistantLink[]>(`${this.base}/assistants`);
  }
  removeAssistant(id: number) {
    return this.http.delete<{ message: string }>(`${this.base}/assistants/${id}`);
  }

  logs(q: Query) {
    return this.http.get<Paged<AdminLog>>(`${this.base}/logs`, { params: params(q) });
  }
}
