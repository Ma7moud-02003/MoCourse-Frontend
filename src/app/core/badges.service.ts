import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// The four tiers, in the owner's words (not silver and gold: those would read like a plan).
export type BadgeTier = 'common' | 'special' | 'strong' | 'legend';

export const TIER_LABEL: Record<BadgeTier, string> = {
  common: 'عادي',
  special: 'مميز',
  strong: 'جامد',
  legend: 'أسطوري',
};

// One badge, earned or still locked.
export interface Badge {
  code: string;
  name: string;
  description: string; // what the student has to do
  tier: BadgeTier;
  earned: boolean;
  earnedAt: string | null;
  isNew: boolean; // earned in the last three days
  courses: { courseId: number; courseTitle: string; earnedAt: string }[]; // for a badge earned per course
  progress: { current: number; target: number } | null; // how far a locked badge is
}

export interface BadgesResult {
  earnedCount: number;
  total: number;
  badges: Badge[];
}

@Injectable({ providedIn: 'root' })
export class BadgesService {
  private http = inject(HttpClient);

  // GET /api/badges/me
  mine() {
    return this.http.get<BadgesResult>(`${API_URL}/badges/me`);
  }

  // GET /api/badges/student/:id (teacher only: a student of one of his courses)
  forStudent(studentId: number) {
    return this.http.get<BadgesResult>(`${API_URL}/badges/student/${studentId}`);
  }
}
