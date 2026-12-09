import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';
import { CourseLevel } from './course.service';

// How hard a question is. The backend writes the value; the label is what the teacher reads.
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: { value: QuestionDifficulty; label: string }[] = [
  { value: 'easy', label: 'سهل' },
  { value: 'medium', label: 'متوسط' },
  { value: 'hard', label: 'صعب' },
];

export function difficultyLabel(value: QuestionDifficulty | null | undefined): string {
  return DIFFICULTIES.find((item) => item.value === value)?.label ?? 'متوسط';
}

// One question in the teacher's own bank.
export interface BankQuestion {
  id: number;
  question: string;
  type: 'mcq' | 'true_false';
  difficulty: QuestionDifficulty;
  difficultyLabel: string;
  mark: number;
  grade: CourseLevel | null;
  courseId: number | null;
  sectionId: number | null;
  lessonId: number | null;
  courseTitle: string | null;
  sectionTitle: string | null;
  lessonTitle: string | null;
  imageUrl: string | null;
  choices: { id: number; text: string; isCorrect: boolean; order: number }[];
  originQuizId: number | null;
  createdAt: string;
}

export interface BankPage {
  items: BankQuestion[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: { easy: number; medium: number; hard: number };
  totalInBank: number;
}

export interface BankFilters {
  grade?: CourseLevel | '';
  lessonId?: number | null;
  type?: 'mcq' | 'true_false' | '';
  courseId?: number | null;
  difficulty?: QuestionDifficulty | '';
  search?: string;
  page?: number;
  limit?: number;
}

export interface NewBankQuestion {
  question: string;
  type: 'mcq' | 'true_false';
  difficulty: QuestionDifficulty;
  mark: number;
  grade?: CourseLevel;
  lessonId?: number;
  choices: { text: string; isCorrect: boolean; order: number }[];
}

// What the one-click pick answers: the questions it found and what it could not fill.
export interface PickResult {
  items: BankQuestion[];
  report: {
    asked: { easy: number; medium: number; hard: number };
    found: { easy: number; medium: number; hard: number };
    totalAsked: number;
    totalFound: number;
    complete: boolean;
    shortfall: { easy?: number; medium?: number; hard?: number };
  };
  counts: { easy: number; medium: number; hard: number };
}

// بنك الأسئلة: the teacher's own questions, written once and used in any exam.
@Injectable({ providedIn: 'root' })
export class QuestionBankService {
  private http = inject(HttpClient);

  private params(filters: BankFilters): HttpParams {
    let params = new HttpParams();
    if (filters.grade) params = params.set('grade', filters.grade);
    if (filters.lessonId) params = params.set('lessonId', filters.lessonId);
    if (filters.courseId) params = params.set('courseId', filters.courseId);
    if (filters.difficulty) params = params.set('difficulty', filters.difficulty);
    if (filters.type) params = params.set('type', filters.type);
    if (filters.search?.trim()) params = params.set('search', filters.search.trim());
    if (filters.page) params = params.set('page', filters.page);
    if (filters.limit) params = params.set('limit', filters.limit);
    return params;
  }

  // GET /api/question-bank
  list(filters: BankFilters = {}) {
    return this.http.get<BankPage>(`${API_URL}/question-bank`, { params: this.params(filters) });
  }

  // POST /api/question-bank
  create(body: NewBankQuestion) {
    return this.http.post<BankQuestion>(`${API_URL}/question-bank`, body);
  }

  // PATCH /api/question-bank/:id
  update(id: number, body: Partial<NewBankQuestion>) {
    return this.http.patch<BankQuestion>(`${API_URL}/question-bank/${id}`, body);
  }

  // DELETE /api/question-bank/:id
  remove(id: number) {
    return this.http.delete<{ deleted: boolean }>(`${API_URL}/question-bank/${id}`);
  }

  // POST /api/question-bank/auto-pick — 5 easy, 10 medium, 5 hard, for example.
  // The backend validates every field it is given, so a filter the teacher left on "all"
  // must be left out of the body: an empty string is a 400, not "no filter".
  autoPick(body: {
    grade?: CourseLevel | '';
    lessonId?: number | null;
    courseId?: number | null;
    type?: 'mcq' | 'true_false' | '';
    easy?: number;
    medium?: number;
    hard?: number;
  }) {
    const clean: Record<string, string | number> = {};
    if (body.grade) clean['grade'] = body.grade;
    if (body.type) clean['type'] = body.type;
    if (body.lessonId) clean['lessonId'] = body.lessonId;
    if (body.courseId) clean['courseId'] = body.courseId;
    if (body.easy) clean['easy'] = body.easy;
    if (body.medium) clean['medium'] = body.medium;
    if (body.hard) clean['hard'] = body.hard;
    return this.http.post<PickResult>(`${API_URL}/question-bank/auto-pick`, clean);
  }

  // POST /api/question-bank/into-exam — copies the chosen questions into the exam
  intoExam(quizId: number, questionIds: number[]) {
    return this.http.post<{ added: number; questions: number[] }>(
      `${API_URL}/question-bank/into-exam`,
      { quizId, questionIds },
    );
  }
}
