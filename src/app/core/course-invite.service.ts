import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// What the teacher is told after he adds an email to a course.
export interface InviteResult {
  message: string;
  enrolled: boolean; // the email already had an account, so the student is in now
  invited: boolean; // no account yet: an invitation went out
  email: string;
  courseTitle: string;
  mailFailed?: boolean; // the email could not be sent; the message carries the link to share
}

export interface PendingInvites {
  courseId: number;
  courseTitle: string;
  count: number;
  invites: { id: number; email: string; createdAt: string | null }[];
}

// Free enrolment by email: the teacher adds a student to his course without any payment.
@Injectable({ providedIn: 'root' })
export class CourseInviteService {
  private http = inject(HttpClient);

  // POST /api/course-invites
  invite(courseId: number, email: string, note?: string) {
    const body: { courseId: number; email: string; note?: string } = { courseId, email };
    if (note?.trim()) body.note = note.trim();
    return this.http.post<InviteResult>(`${API_URL}/course-invites`, body);
  }

  // GET /api/course-invites/course/:courseId — the ones still waiting for a sign-up
  list(courseId: number) {
    return this.http.get<PendingInvites>(`${API_URL}/course-invites/course/${courseId}`);
  }

  // PATCH /api/course-invites/:id/revoke
  revoke(id: number) {
    return this.http.patch<{ message: string }>(`${API_URL}/course-invites/${id}/revoke`, {});
  }
}
