import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

export type ExamDifficulty = 'easy' | 'medium' | 'hard';
export type ExamQuestionType = 'mcq' | 'true_false' | 'mixed';
export type DraftQuestionKind = 'mcq' | 'true_false';

// One question as the AI wrote it, before the teacher saves it into the exam.
export interface DraftQuestion {
  type: DraftQuestionKind;
  question: string;
  mark: number;
  choices: { text: string; isCorrect: boolean }[];
}

// What the teacher sends: the lesson itself (a PDF or pasted text) and what he wants from it.
export interface GenerateExamRequest {
  file?: File | null;
  sourceText?: string;
  topic?: string;
  grade?: string;
  // Which pages of the PDF to use, like "2-7". Empty means the whole file.
  pages?: string;
  note?: string;
  count: number;
  type: ExamQuestionType;
  difficulty: ExamDifficulty;
}

// What the server says back: the draft questions, whether the lesson had to be cut to fit,
// and what is left of the daily limits so the screen can say it before an error does.
export interface GeneratedExam {
  questions: DraftQuestion[];
  truncated: boolean;
  // The pages the questions came from, when he picked some ("2,3,4").
  pagesUsed?: string;
  remaining: { leftToday: number; leftForEveryoneToday: number };
}

// The lessons found inside a PDF, so he can pick which pages to use.
export interface PdfOutline {
  pages: number;
  sections: { title: string; from: number; to: number }[];
}

// Asking the server to write an exam. Nothing is saved by this call: the questions come back
// for the teacher to read and edit, then he saves them through the normal question endpoint.
@Injectable({ providedIn: 'root' })
export class ExamAiService {
  private http = inject(HttpClient);

  outline(file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<PdfOutline>(`${API_URL}/exam-ai/outline`, form);
  }

  generate(req: GenerateExamRequest) {
    // A PDF goes up as a file, with the rest of the choices as form fields beside it.
    if (req.file) {
      const form = new FormData();
      form.append('file', req.file, req.file.name);
      form.append('count', String(req.count));
      form.append('type', req.type);
      form.append('difficulty', req.difficulty);
      if (req.sourceText?.trim()) form.append('sourceText', req.sourceText.trim());
      if (req.topic?.trim()) form.append('topic', req.topic.trim());
      if (req.grade?.trim()) form.append('grade', req.grade.trim());
      if (req.pages?.trim()) form.append('pages', req.pages.trim());
      if (req.note?.trim()) form.append('note', req.note.trim());
      return this.http.post<GeneratedExam>(`${API_URL}/exam-ai/generate`, form);
    }

    return this.http.post<GeneratedExam>(`${API_URL}/exam-ai/generate`, {
      count: req.count,
      type: req.type,
      difficulty: req.difficulty,
      sourceText: req.sourceText?.trim() || undefined,
      topic: req.topic?.trim() || undefined,
      grade: req.grade?.trim() || undefined,
      note: req.note?.trim() || undefined,
    });
  }
}
