import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// One assistant of the teacher, as the teacher's page lists him.
export interface MyAssistant {
  id: number; // the link id
  addedAt: string;
  assistant: { id: number; fullName: string; email: string; avatar: string | null };
}

// A student of the teacher, as the assistant's list shows him.
export interface AssistantStudent {
  id: number;
  fullName: string;
  email: string;
  avatar: string | null;
}

// One student's account for review (only about this teacher's courses; no password, no money totals).
export interface StudentReview {
  student: AssistantStudent & { joinedAt: string; emailVerified: boolean };
  enrollments: {
    enrollmentId: number;
    status: string;
    enrolledAt: string;
    completedAt: string | null;
    course: { id: number; title: string };
  }[];
  purchases: {
    purchaseId: number;
    status: string;
    amount: number;
    transactionId: string | null;
    paymentMethod: string | null;
    proofUrl: string | null;
    suspicious: boolean;
    suspiciousReason: string | null;
    submittedAt: string | null;
    course: { id: number; title: string };
  }[];
}

// The teacher manages his assistants; the assistant reads his teacher's students.
// Accepting or refusing transfers uses the same calls the teacher uses (TeacherService),
// the backend lets the assistant through for his own teacher only.
@Injectable({ providedIn: 'root' })
export class AssistantService {
  private http = inject(HttpClient);

  // POST /api/assistant — the teacher adds an existing account by email
  add(email: string) {
    return this.http.post<{ message: string }>(`${API_URL}/assistant`, { email });
  }

  // GET /api/assistant — the teacher's assistants
  list() {
    return this.http.get<MyAssistant[]>(`${API_URL}/assistant`);
  }

  // DELETE /api/assistant/:assistantId — the link goes away, the account was a normal student all along
  remove(assistantUserId: number) {
    return this.http.delete<{ message: string }>(`${API_URL}/assistant/${assistantUserId}`);
  }

  // GET /api/assistant/me — who is my teacher
  myTeacher() {
    return this.http.get<{ teacher: { id: number; fullName: string; avatar: string | null } }>(
      `${API_URL}/assistant/me`,
    );
  }

  // GET /api/assistant/students
  students() {
    return this.http.get<AssistantStudent[]>(`${API_URL}/assistant/students`);
  }

  // GET /api/assistant/students/:studentId
  student(studentId: number) {
    return this.http.get<StudentReview>(`${API_URL}/assistant/students/${studentId}`);
  }
}
