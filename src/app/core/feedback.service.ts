import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

export type FeedbackType = 'complaint' | 'suggestion';
export type FeedbackStatus = 'new' | 'read' | 'resolved';

// What a teacher sees of his own message.
export interface MyFeedback {
  id: number;
  type: FeedbackType;
  subject: string;
  body: string;
  status: FeedbackStatus;
  // 'teacher' or 'student': who wrote it
  senderRole: 'teacher' | 'student';
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

// What the admin sees: the same message plus who sent it.
export interface AdminFeedback extends MyFeedback {
  senderId: number;
  senderName: string | null;
  senderEmail: string | null;
}

export interface FeedbackPage<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Complaints and suggestions: teachers and students write to the admin, the admin answers.
@Injectable({ providedIn: 'root' })
export class FeedbackService {
  private http = inject(HttpClient);

  // ---- teacher
  send(body: { type: FeedbackType; subject: string; body: string }) {
    return this.http.post<MyFeedback>(`${API_URL}/feedback`, body);
  }
  mine(page: number) {
    return this.http.get<FeedbackPage<MyFeedback>>(`${API_URL}/feedback/mine`, { params: { page } });
  }

  // ---- admin
  adminList(q: { page: number; status: string; type: string; role: string; search: string }) {
    let params = new HttpParams().set('page', q.page);
    if (q.status) params = params.set('status', q.status);
    if (q.type) params = params.set('type', q.type);
    if (q.role) params = params.set('role', q.role);
    if (q.search) params = params.set('search', q.search);
    return this.http.get<FeedbackPage<AdminFeedback>>(`${API_URL}/admin/feedback`, { params });
  }
  newCount() {
    return this.http.get<{ newCount: number }>(`${API_URL}/admin/feedback/new-count`);
  }
  setStatus(id: number, status: 'read' | 'resolved') {
    return this.http.patch<MyFeedback>(`${API_URL}/admin/feedback/${id}/status`, { status });
  }
  reply(id: number, reply: string) {
    return this.http.patch<MyFeedback>(`${API_URL}/admin/feedback/${id}/reply`, { reply });
  }
}

export function feedbackTypeText(type: string): string {
  return type === 'suggestion' ? 'اقتراح' : 'شكوى';
}

export function feedbackStatusText(status: string): string {
  if (status === 'resolved') return 'اتحلّت';
  if (status === 'read') return 'اتقرت';
  return 'جديدة';
}
