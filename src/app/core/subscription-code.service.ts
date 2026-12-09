import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// One code as the teacher sees it in his list.
export interface SubscriptionCode {
  id: number;
  code: string;
  section: { id: number; title: string } | null; // empty = the whole course
  state: 'available' | 'used' | 'revoked' | 'expired';
  stateLabel: string;
  studentEmail: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  usedAt: string | null;
  usedBy: { id: number; fullName: string; email: string } | null;
  createdAt: string;
}

export interface CodeList {
  courseId: number;
  courseTitle: string;
  total: number;
  counts: { available: number; used: number; revoked: number; expired: number };
  codes: SubscriptionCode[];
}

export interface GenerateCodesBody {
  courseId: number;
  count?: number;
  sectionId?: number; // empty = the whole course; set = the code opens only this section
  expiresOn?: string; // YYYY-MM-DD, the whole day counts
  email?: string; // only this student may use the code
}

// What the student gets back when a code works.
export interface RedeemResult {
  message: string;
  courseId: number;
  courseTitle: string;
  sectionTitle: string | null; // set when the code opened one section only
  amount: number;
}

// Per-student subscription codes: the teacher makes them, the student types one instead of paying.
@Injectable({ providedIn: 'root' })
export class SubscriptionCodeService {
  private http = inject(HttpClient);

  // POST /api/subscription-codes
  generate(body: GenerateCodesBody) {
    return this.http.post<{ created: number; codes: SubscriptionCode[] }>(
      `${API_URL}/subscription-codes`,
      body,
    );
  }

  // GET /api/subscription-codes/course/:courseId
  list(courseId: number) {
    return this.http.get<CodeList>(`${API_URL}/subscription-codes/course/${courseId}`);
  }

  // PATCH /api/subscription-codes/:id/revoke
  revoke(id: number) {
    return this.http.patch<{ message: string; state: string }>(
      `${API_URL}/subscription-codes/${id}/revoke`,
      {},
    );
  }

  // POST /api/subscription-codes/redeem
  redeem(code: string) {
    return this.http.post<RedeemResult>(`${API_URL}/subscription-codes/redeem`, { code });
  }
}
