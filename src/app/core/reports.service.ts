import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// The money period on the reports page: this month, the last three months, this year, or everything.
export type ReportPeriod = 'month' | 'quarter' | 'year' | 'all';

// One course of the teacher's report.
export interface CourseReport {
  id: number;
  title: string;
  price: number;
  isPublished: boolean;
  isFinished: boolean;
  students: number;
  activeStudents: number;
  completedStudents: number;
  completionPercent: number; // 0 to 100
  avgProgressPercent: number; // how far the average student got, 0 to 100
  revenuePeriod: number; // money from the chosen period
  revenueTotal: number; // money since the beginning
}

export interface TeacherReport {
  period: ReportPeriod;
  periodStart: string | null; // when the chosen period starts; null for "all time"
  generatedAt: string;
  currency: 'EGP';
  overall: {
    courses: number;
    students: number;
    activeStudents: number;
    completedStudents: number;
    completionPercent: number;
    avgProgressPercent: number;
    revenuePeriod: number;
    revenueTotal: number;
  };
  courses: CourseReport[];
}

// GET /api/reports/teacher — the per-course numbers for the signed-in teacher.
@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);

  teacher(period: ReportPeriod) {
    const params = new HttpParams().set('period', period);
    return this.http.get<TeacherReport>(`${API_URL}/reports/teacher`, { params });
  }
}
