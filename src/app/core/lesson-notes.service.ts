import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// A private note of the student on one lesson.
export interface LessonNote {
  id: number;
  lessonId: number;
  body: string;
  second: number | null; // the second of the video it is about; null for a pdf or a written lesson
  createdAt: string;
  updatedAt: string;
}

// A note in the "all my notes" page: it also says which lesson and course it belongs to.
export interface MyNote extends LessonNote {
  lessonTitle: string;
  courseId: number;
  courseTitle: string;
}

// 75 -> "1:15", 3725 -> "1:02:05"
export function clock(second: number): string {
  const s = Math.max(0, Math.floor(second));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`;
}

@Injectable({ providedIn: 'root' })
export class LessonNotesService {
  private http = inject(HttpClient);

  forLesson(lessonId: number) {
    return this.http.get<LessonNote[]>(`${API_URL}/lesson-notes/lesson/${lessonId}`);
  }

  add(lessonId: number, body: string, second?: number) {
    return this.http.post<LessonNote>(`${API_URL}/lesson-notes/lesson/${lessonId}`, {
      body,
      ...(second === undefined ? {} : { second: Math.floor(second) }),
    });
  }

  edit(id: number, body: string) {
    return this.http.patch<LessonNote>(`${API_URL}/lesson-notes/${id}`, { body });
  }

  remove(id: number) {
    return this.http.delete<{ deleted: boolean }>(`${API_URL}/lesson-notes/${id}`);
  }

  mine(courseId?: number) {
    let params = new HttpParams();
    if (courseId) params = params.set('courseId', courseId);
    return this.http.get<MyNote[]>(`${API_URL}/lesson-notes/mine`, { params });
  }
}
