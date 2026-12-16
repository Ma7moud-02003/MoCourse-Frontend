import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// One message in a lesson's community: a question, or an answer to one.
export interface CommunityMessage {
  id: number;
  body: string;
  createdAt: string;
  authorName: string;
  authorRole: 'teacher' | 'assistant' | 'student';
  mine: boolean;
}

export interface CommunityQuestion extends CommunityMessage {
  answers: CommunityMessage[];
}

export interface CommunityThread {
  canModerate: boolean;
  questions: CommunityQuestion[];
}

// One question in the teacher's own list: it also says which lesson and course it is on.
export interface TeacherQuestion {
  id: number;
  body: string;
  createdAt: string;
  lessonId: number;
  lessonTitle: string;
  courseId: number;
  courseTitle: string;
  authorName: string;
  answers: number;
}

// 2026-12-09T21:04:00Z -> "9 ديسمبر، 11:04 م"
export function messageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' });
  const time = date.toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  return `${day}، ${time}`;
}

@Injectable({ providedIn: 'root' })
export class LessonCommunityService {
  private http = inject(HttpClient);

  thread(lessonId: number) {
    return this.http.get<CommunityThread>(`${API_URL}/lesson-community/lesson/${lessonId}`);
  }

  ask(lessonId: number, body: string) {
    return this.http.post<{ id: number }>(`${API_URL}/lesson-community/lesson/${lessonId}`, { body });
  }

  answer(questionId: number, body: string) {
    return this.http.post<{ id: number }>(`${API_URL}/lesson-community/${questionId}/answer`, { body });
  }

  remove(id: number) {
    return this.http.delete<{ deleted: boolean }>(`${API_URL}/lesson-community/${id}`);
  }

  // the teacher's own view: the newest questions on every course he teaches
  teacherQuestions() {
    return this.http.get<TeacherQuestion[]>(`${API_URL}/lesson-community/mine`);
  }
}
