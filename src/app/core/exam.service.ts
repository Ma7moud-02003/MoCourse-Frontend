import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { API_URL } from './config';

// One exam as the teacher sees it. The times are UTC strings; the browser shows them in local time.
export interface TeacherExam {
  id: number;
  title: string;
  description: string | null;
  passMark: number;
  totalMarks: number;
  opensAt: string;
  closesAt: string;
  timeLimit: number; // minutes each student gets once he starts
  // true = the student sees his score the moment he submits; false = when the exam closes
  showResultImmediately: boolean;
  isPublished: boolean;
  course: { id: number; title: string };
}

// What the badge on an exam says. A published exam whose window has closed is over: it must say so,
// not keep saying it is published. A draft stays a draft whatever the date is.
export type ExamStatusKind = 'draft' | 'published' | 'ended';
export function examStatus(exam: { isPublished: boolean; closesAt: string }): {
  kind: ExamStatusKind;
  label: string;
} {
  if (!exam.isPublished) return { kind: 'draft', label: 'مسودة' };
  const closes = new Date(exam.closesAt).getTime();
  if (Number.isFinite(closes) && closes < Date.now()) return { kind: 'ended', label: 'انتهى' };
  return { kind: 'published', label: 'منشور' };
}

export interface NewExam {
  title: string;
  description: string;
  passMark: number;
  opensAt: string; // full date-time with a zone, like 2026-12-01T09:00:00.000Z
  closesAt: string;
  courseId: number;
  timeLimit?: number; // minutes; left out = the whole open window
  // always sent, so a new exam never depends on the database default
  showResultImmediately: boolean;
}

export type QuestionKind = 'mcq' | 'true_false';

export interface ExamChoice {
  id: number;
  text: string;
  isCorrect: boolean;
  order: number;
}

export interface ExamQuestion {
  id: number;
  type: QuestionKind;
  question: string;
  mark: number;
  order: number;
  imageUrl?: string | null; // the picture above the question, when it has one
  choices: ExamChoice[];
}

export interface NewQuestion {
  question: string;
  type: QuestionKind;
  mark: number;
  order: number;
  imageUrl?: string; // from a finished upload of kind "question"
  imagePublicId?: string;
  choices: { text: string; isCorrect: boolean; order: number }[];
}

// What the teacher does with exams: create one, fill it with questions, then publish it.
@Injectable({ providedIn: 'root' })
export class ExamService {
  private http = inject(HttpClient);

  // GET /api/quiz/quiz-details/:id — one exam with the lesson it belongs to, when it belongs to one.
  // The exam list does not carry the lesson, so the picker asks here to start on it.
  details(examId: number) {
    return this.http.get<{ id: number; lessonId: number | null; sectionId: number | null }>(
      `${API_URL}/quiz/quiz-details/${examId}`,
    );
  }

  // GET /api/quiz/insQuizes returns the exams of ALL his courses, so we keep this course's only.
  forCourse(courseId: number) {
    return this.http
      .get<TeacherExam[]>(`${API_URL}/quiz/insQuizes`)
      .pipe(map((all) => all.filter((exam) => exam.course.id === courseId)));
  }

  // POST /api/quiz — a new exam always starts as a draft (the backend decides)
  create(exam: NewExam) {
    return this.http.post<TeacherExam>(`${API_URL}/quiz`, { ...exam, quizTarget: 'course' });
  }

  // PATCH /api/quiz/:id — the minutes each student gets (only until a student starts the exam)
  setTimeLimit(examId: number, minutes: number) {
    return this.http.patch<TeacherExam>(`${API_URL}/quiz/${examId}`, { timeLimit: minutes });
  }

  // PATCH /api/quiz/:id — students see the exam only after this
  publish(examId: number) {
    return this.http.patch<TeacherExam>(`${API_URL}/quiz/${examId}`, { isPublished: true });
  }

  // GET /api/question/quiz-questions/:examId
  questions(examId: number) {
    return this.http.get<ExamQuestion[]>(`${API_URL}/question/quiz-questions/${examId}`);
  }

  // POST /api/question — the backend takes a list, we send one question at a time
  addQuestion(examId: number, question: NewQuestion) {
    return this.http.post(`${API_URL}/question`, { quizId: examId, questions: [question] });
  }

  // PATCH /api/quiz/:id — changes the name, description, pass mark, minutes or result switch of an exam
  update(
    examId: number,
    changes: {
      title?: string;
      description?: string;
      passMark?: number;
      timeLimit?: number;
      showResultImmediately?: boolean;
    },
  ) {
    return this.http.patch<TeacherExam>(`${API_URL}/quiz/${examId}`, changes);
  }

  // DELETE /api/quiz/:id — the backend refuses (409) once a student started the exam
  delete(examId: number) {
    return this.http.delete(`${API_URL}/quiz/${examId}`);
  }

  // GET /api/quiz/insQuizes — all the exams of all his courses
  all() {
    return this.http.get<TeacherExam[]>(`${API_URL}/quiz/insQuizes`);
  }

  // PATCH /api/question/:id — the text, the mark and the choices of one question.
  // Each choice is sent with its id, so it is changed in place. The backend refuses (409)
  // once a student started the exam.
  updateQuestion(
    questionId: number,
    changes: {
      question?: string;
      mark?: number;
      // a new picture: both. null on both takes the picture off. Left out = unchanged.
      imageUrl?: string | null;
      imagePublicId?: string | null;
      choices?: { id: number; text: string; isCorrect: boolean }[];
    },
  ) {
    return this.http.patch(`${API_URL}/question/${questionId}`, changes);
  }

  // DELETE /api/question/:id
  deleteQuestion(questionId: number) {
    return this.http.delete(`${API_URL}/question/${questionId}`);
  }
}
