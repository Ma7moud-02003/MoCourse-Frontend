import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// One photo of a solution, exactly as Cloudinary returned it after the browser uploaded it.
export interface HomeworkPhoto {
  url: string;
  publicId: string;
}

// What a student handed in for one homework: his photos, his word, and the teacher's correction.
export interface HomeworkSubmission {
  id: number;
  homeworkId: number;
  studentId: number;
  images: HomeworkPhoto[];
  note: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  mark: number | null;
  feedback: string | null;
}

// الواجب: one assignment the teacher hung on a lesson.
export interface Homework {
  id: number;
  courseId: number;
  lessonId: number;
  title: string;
  instructions: string;
  dueAt: string | null;
  maxMark: number | null;
  createdAt: string;
  lessonTitle?: string;
  submitted?: number;
  pending?: number;
}

// The student's view: the homework and his own solution (never anybody else's).
export interface HomeworkForStudent extends Homework {
  submission: HomeworkSubmission | null;
}

// One row of the teacher's roster for one homework.
export interface StudentSolution {
  studentId: number;
  fullName: string;
  email: string;
  suspended: boolean;
  submission: HomeworkSubmission | null;
}

export interface HomeworkForTeacher extends Homework {
  students: StudentSolution[];
}

export interface CourseHomework {
  courseId: number;
  courseTitle: string;
  students: number;
  homework: Homework[];
}

export interface LessonHomework {
  lessonId: number;
  lessonTitle: string;
  homework: HomeworkForStudent[];
}

// "واجباتي": one line of the student's homework list — the homework, its course and lesson, and
// where he stands on it.
export interface MyHomeworkRow {
  id: number;
  courseId: number;
  courseTitle: string;
  lessonId: number;
  lessonTitle: string;
  title: string;
  dueAt: string | null;
  maxMark: number | null;
  createdAt: string;
  state: 'new' | 'pending' | 'reviewed';
  mark: number | null;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface MyHomework {
  homework: MyHomeworkRow[];
}

export interface NewHomework {
  lessonId: number;
  title: string;
  instructions: string;
  dueAt?: string | null;
  maxMark?: number | null;
}

@Injectable({ providedIn: 'root' })
export class HomeworkService {
  private http = inject(HttpClient);

  // POST /api/homework — the teacher hangs a homework on one of his lessons
  create(body: NewHomework) {
    return this.http.post<Homework>(`${API_URL}/homework`, body);
  }

  // PATCH /api/homework/:id — change the words, the deadline or the total mark
  update(id: number, body: Partial<NewHomework>) {
    return this.http.patch<Homework>(`${API_URL}/homework/${id}`, body);
  }

  // DELETE /api/homework/:id — the homework and the photos handed in for it
  remove(id: number) {
    return this.http.delete<{ deleted: boolean }>(`${API_URL}/homework/${id}`);
  }

  // GET /api/homework/course/:courseId — every homework of one course, with the counts
  forCourse(courseId: number) {
    return this.http.get<CourseHomework>(`${API_URL}/homework/course/${courseId}`);
  }

  // GET /api/homework/:id — one homework and the whole roster (the teacher's view)
  forTeacher(id: number) {
    return this.http.get<HomeworkForTeacher>(`${API_URL}/homework/${id}`);
  }

  // POST /api/homework/:id/review — correct one student's solution
  review(id: number, body: { studentId: number; mark?: number | null; feedback?: string | null }) {
    return this.http.post<HomeworkSubmission>(`${API_URL}/homework/${id}/review`, body);
  }

  // GET /api/homework/lesson/:lessonId — the homework of a lesson, with the student's own solution
  forLesson(lessonId: number) {
    return this.http.get<LessonHomework>(`${API_URL}/homework/lesson/${lessonId}`);
  }

  // GET /api/homework/:id/mine — one homework as the student sees it
  mine(id: number) {
    return this.http.get<HomeworkForStudent>(`${API_URL}/homework/${id}/mine`);
  }

  // GET /api/homework/mine — "واجباتي": every homework in his courses, newest first
  allMine() {
    return this.http.get<MyHomework>(`${API_URL}/homework/mine`);
  }

  // POST /api/homework/:id/submission — hand in, or replace the photos until it is corrected
  submit(id: number, body: { images: HomeworkPhoto[]; note?: string | null }) {
    return this.http.post<HomeworkSubmission>(`${API_URL}/homework/${id}/submission`, body);
  }
}
