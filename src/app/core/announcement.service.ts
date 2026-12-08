import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

export interface Announcement {
  id: number;
  title: string;
  body: string;
  audience: 'all' | 'one';
  teacherId: number | null;
  recipients: number;
  createdAt: string;
  delivered?: number;
}

// The admin writes to the teachers: one of them, or all of them.
@Injectable({ providedIn: 'root' })
export class AnnouncementService {
  private http = inject(HttpClient);
  private base = `${API_URL}/admin/announcements`;

  send(body: { title: string; body: string; teacherId?: number }) {
    return this.http.post<Announcement>(this.base, body);
  }

  list() {
    return this.http.get<{ items: Announcement[]; total: number }>(this.base);
  }
}
