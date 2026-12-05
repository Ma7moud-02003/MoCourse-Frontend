import { map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { API_URL } from './config';

// A number that is never NaN: anything invalid becomes 0.
export function safeNumber(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

// A whole percentage from 0 to 100: anything invalid becomes 0.
export function safePercent(v: unknown): number {
  return Math.min(100, Math.max(0, Math.round(safeNumber(v))));
}

// How far a student got in one lesson.
export interface LessonProgress {
  lastPosition: number; // the second he stopped at
  completed: boolean;
}

// How far a student got in the whole course.
export interface CourseProgress {
  totalLesoons: number; // the backend spells it this way
  completedLessons: number;
  persentage: number; // 0 to 100, the backend spells it this way too
}

// Where to continue in a course: the lesson he touched last.
export interface ResumePoint {
  lessonId: number;
  title: string;
  duration: number | null;
  lastPosition: number;
  completed: boolean;
}

// What the student has finished. All of these need him to be enrolled in the course.
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  // GET /api/progress/lessson_progress/:id (three s in "lessson" is the backend's spelling)
  lesson(lessonId: number) {
    return this.http.get<LessonProgress>(`${API_URL}/progress/lessson_progress/${lessonId}`);
  }

  // GET /api/progress/course_progress/:id
  course(courseId: number) {
    return this.http
      .get<CourseProgress>(`${API_URL}/progress/course_progress/${courseId}`)
      .pipe(
        map((p) => ({
          ...p,
          totalLesoons: safeNumber(p?.totalLesoons),
          completedLessons: safeNumber(p?.completedLessons),
          persentage: safePercent(p?.persentage), // whole numbers, 0 to 100
        })),
      );
  }

  // GET /api/progress/resume/:courseId (null when the course has no lessons)
  resume(courseId: number) {
    return this.http.get<ResumePoint | null>(`${API_URL}/progress/resume/${courseId}`);
  }

  // PATCH /api/progress/update_lesson
  // A video sends the second it reached, and the backend marks it done at 90%.
  // A PDF or a written lesson sends completed: true when the student says he finished it.
  // duration is the video's real length. The backend needs it when the lesson row has no stored
  // length (a video on Bunny only reports its length after processing), otherwise it cannot tell
  // whether the student watched 90%.
  save(lessonId: number, lastPosition: number, completed?: boolean, duration?: number) {
    return this.http.patch<LessonProgress>(`${API_URL}/progress/update_lesson`, {
      lessonId,
      lastPosition: Math.floor(lastPosition),
      ...(completed ? { completed: true } : {}),
      ...(duration && duration > 0 ? { duration: Math.round(duration) } : {}),
    });
  }

  // The same position, sent as the tab closes or he switches away. The app's own request
  // would be cut off mid-flight there, so this one is a fetch that keeps going (keepalive)
  // after the page is gone. It sends nothing back: the page is already leaving.
  saveOnExit(lessonId: number, lastPosition: number, duration?: number) {
    const token = this.auth.token();
    const body = JSON.stringify({
      lessonId,
      lastPosition: Math.floor(lastPosition),
      ...(duration && duration > 0 ? { duration: Math.round(duration) } : {}),
    });
    void fetch(`${API_URL}/progress/update_lesson`, {
      method: 'PATCH',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body,
    }).catch(() => undefined);
  }
}
