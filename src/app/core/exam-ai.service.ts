import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

export type ExamDifficulty = 'easy' | 'medium' | 'hard';

// One question as the AI wrote it, before the teacher saves it.
export interface DraftQuestion {
  question: string;
  choices: { text: string; isCorrect: boolean }[];
}

// What the server says back: the questions, and what is left of the daily and minute limits
// so the screen can tell him instead of surprising him with an error later.
export interface GeneratedExam {
  questions: DraftQuestion[];
  remaining: { leftThisMinute: number; leftToday: number };
}

// Asking the server to write an exam. Nothing is saved by this call: the questions come back
// for the teacher to read, edit and then save through the normal exam flow.
@Injectable({ providedIn: 'root' })
export class ExamAiService {
  private http = inject(HttpClient);

  generate(body: { instructions: string; count: number; difficulty: ExamDifficulty }) {
    return this.http.post<GeneratedExam>(`${API_URL}/exam-ai/generate`, { ...body, type: 'MCQ' });
  }
}
