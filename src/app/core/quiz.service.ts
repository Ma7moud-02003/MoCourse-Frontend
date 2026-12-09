import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// One exam of a course, as it shows in the list on the course page.
export interface Quiz {
  id: number;
  title: string;
  description: string | null;
  passMark: number; // the score you need to pass
  totalMarks: number; // the sum of all question marks
  timeLimit: number; // minutes
  opensAt: string | null;
  closesAt: string | null;
  instructions: string | null;
}

// One question inside an attempt. The backend deliberately sends no sign of
// which choice is the right one, so the page cannot leak the answer.
export interface QuizQuestion {
  id: number;
  question: string;
  imageUrl?: string | null;
  mark: number;
  choices: { id: number; text: string }[];
}

export interface AttemptQuestions {
  attemptId: number;
  quizId: number;
  expiresAt: string;
  serverNow: string;
  questions: QuizQuestion[];
}

// What the backend answers when the student starts an exam.
// Usually it sends the open attempt (new or resumed). If he already finished it,
// it sends the result instead, and the page shows the score straight away.
export type StartResponse = AttemptInfo | QuizResult;

export interface AttemptInfo {
  attemptId: number;
  quizId: number;
  startedAt: string;
  expiresAt: string;
  serverNow: string;
  resumed: boolean; // true when he had an attempt already open
  answers: { questionId: number; choiceId: number }[]; // the answers he saved before
}

// Is this answer the finished result, or the attempt we can continue?
export function isFinishedResult(answer: StartResponse): answer is QuizResult {
  return 'submitted' in answer && answer.submitted === true;
}

export interface QuizResult {
  attemptId: number;
  quizId: number;
  // a teacher who turned "show the result immediately" off holds the score back until the exam closes:
  // then resultHidden is true, resultOpensAt says when it appears, and the score fields are not sent at all
  resultHidden: boolean;
  resultOpensAt: string | null;
  score?: number;
  totalMarks?: number;
  percentage?: number;
  passMark?: number;
  passed?: boolean;
  submittedAt: string;
  // the answers review opens only when the exam window closes: another student may still
  // be sitting the same exam, so the answer key cannot be out before that
  reviewOpensAt: string | null;
  reviewAvailable: boolean;
}

// The student's own attempt on one exam, so the first screen can say he already finished it.
export interface MyAttempt {
  attemptId: number;
  quizId: number;
  submitted: boolean;
  finished: boolean;
  expiresAt: string;
  result: QuizResult | null;
}

export interface ReviewChoice {
  id: number;
  text: string;
  isCorrect: boolean;
}

export interface ReviewQuestion {
  id: number;
  question: string;
  imageUrl?: string | null;
  type: string;
  mark: number;
  choices: ReviewChoice[];
  chosenChoiceId: number | null;
  isCorrect: boolean;
  earnedMark: number;
}

// The answers review after the exam closes: what he picked, what was right.
export interface AttemptReview {
  attemptId: number;
  quizId: number;
  result: QuizResult;
  reviewOpensAt: string | null;
  questions: ReviewQuestion[];
}

// Everything about exams: the list, and one student's attempt.
@Injectable({ providedIn: 'root' })
export class QuizService {
  private http = inject(HttpClient);

  // GET /api/quiz/courseQuiz/:courseId — the published exams of one course
  courseQuizzes(courseId: number) {
    return this.http.get<Quiz[]>(`${API_URL}/quiz/courseQuiz/${courseId}`);
  }

  // POST /api/quiz-attempt/start/:quizId — start the attempt, or continue the one already open
  start(quizId: number) {
    return this.http.post<StartResponse>(`${API_URL}/quiz-attempt/start/${quizId}`, {});
  }

  // GET /api/quiz-attempt/:attemptId/questions
  questions(attemptId: number) {
    return this.http.get<AttemptQuestions>(`${API_URL}/quiz-attempt/${attemptId}/questions`);
  }

  // PUT /api/quiz-attempt/:attemptId/answer — save one answer
  saveAnswer(attemptId: number, questionId: number, choiceId: number) {
    return this.http.put(`${API_URL}/quiz-attempt/${attemptId}/answer`, { questionId, choiceId });
  }

  // POST /api/quiz-attempt/:attemptId/submit — hand the exam in and get the score
  submit(attemptId: number) {
    return this.http.post<QuizResult>(`${API_URL}/quiz-attempt/${attemptId}/submit`, {});
  }

  // GET /api/quiz-attempt/:attemptId/result
  result(attemptId: number) {
    return this.http.get<QuizResult>(`${API_URL}/quiz-attempt/${attemptId}/result`);
  }

  // GET /api/quiz-attempt/quiz/:quizId/mine — the student's own attempt, if he has one
  mine(quizId: number) {
    return this.http.get<{ attempt: MyAttempt | null }>(`${API_URL}/quiz-attempt/quiz/${quizId}/mine`);
  }

  // GET /api/quiz-attempt/:attemptId/review — the answers review, open only after the exam closes
  review(attemptId: number) {
    return this.http.get<AttemptReview>(`${API_URL}/quiz-attempt/${attemptId}/review`);
  }
}
