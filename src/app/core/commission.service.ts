import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// Where one month's platform commission stands.
export type CommissionStatus = 'pending' | 'submitted' | 'paid' | 'free' | 'void';

// What the teacher owes for one month.
export interface CommissionInvoice {
  id: number;
  period: string; // 'YYYY-MM'
  periodLabel: string; // 'نوفمبر 2026'
  earnings: number; // what he earned that month, before the platform's cut
  amount: number; // what he owes
  ratePercent: number;
  status: CommissionStatus;
  statusLabel: string;
  dueAt: string | null;
  dueLabel: string | null;
  paidAt: string | null;
  submittedAt: string | null;
  teacherNote: string | null;
  adminNote: string | null;
  canSubmit: boolean;
}

// One way to send the platform its money.
export interface CommissionPayLine {
  method: string;
  value: string;
}

// Whether adding courses and lessons is blocked right now, and why.
export interface CommissionBlock {
  blocked: boolean;
  amount: number;
  months: string[];
  monthLabels: string[];
  dueAt: string | null;
  dueLabel: string | null;
  nextDueAt: string | null;
  nextDueLabel: string | null;
  awaitingAdmin: boolean;
  message: string | null;
}

// The teacher's own page: the months, how to pay, and the block.
export interface TeacherCommission {
  enabled: boolean;
  ratePercent?: number;
  dueDays?: number;
  currency?: string;
  timeZone?: string;
  pay?: CommissionPayLine[];
  payOwner?: string | null;
  current?: {
    period: string;
    label: string;
    earnings: number;
    freeMonth: boolean;
    estimatedAmount: number;
  };
  invoices?: CommissionInvoice[];
  totals?: { outstanding: number; awaitingReview: number; paid: number };
  block?: CommissionBlock;
}

// One row of the admin's list: a teacher's month, with his name.
export interface AdminCommissionInvoice extends CommissionInvoice {
  teacherId: number;
  teacherName: string | null;
  teacherEmail: string | null;
  markedPaidById: number | null;
  // only on a settled month: the calculation now says something different from what was recorded
  drift: { recorded: number; recalculated: number } | null;
}

export interface AdminCommission {
  enabled: boolean;
  period: string | null;
  ratePercent: number;
  totals: {
    outstanding: number;
    pendingAmount: number;
    submittedAmount: number;
    paidAmount: number;
    pending: number;
    submitted: number;
    paid: number;
    free: number;
  };
  invoices: AdminCommissionInvoice[];
}

// The platform's cut from each teacher's monthly earnings. The money never passes through the
// platform, so it works out what each teacher owes, he transfers it, and the admin confirms it.
// Everything here answers "not enabled" while the feature is switched off on the server.
@Injectable({ providedIn: 'root' })
export class CommissionService {
  private http = inject(HttpClient);

  // GET /api/commission/status — one cheap answer, used to show or hide the menu item
  status() {
    return this.http.get<{ enabled: boolean }>(`${API_URL}/commission/status`);
  }

  // GET /api/teacher/commission — his months, how to pay, and whether he is blocked
  mine() {
    return this.http.get<TeacherCommission>(`${API_URL}/teacher/commission`);
  }

  // POST /api/teacher/commission/:id/paid — he says he transferred the money
  tellPaid(id: number, note?: string) {
    return this.http.post<{ message: string }>(`${API_URL}/teacher/commission/${id}/paid`, note ? { note } : {});
  }

  // GET /api/admin/commission?period=YYYY-MM — every teacher's month, newest first
  list(period?: string) {
    const params = period ? new HttpParams().set('period', period) : undefined;
    return this.http.get<AdminCommission>(`${API_URL}/admin/commission`, { params });
  }

  // POST /api/admin/commission/run — the month-end calculation (safe to press any time)
  run(period?: string) {
    return this.http.post<AdminCommission>(`${API_URL}/admin/commission/run`, period ? { period } : {});
  }

  // PATCH /api/admin/commission/:id — confirm a transfer, or take back a wrong confirmation
  decide(id: number, status: 'paid' | 'pending', note?: string) {
    const body: { status: 'paid' | 'pending'; note?: string } = { status };
    if (note) body.note = note;
    return this.http.patch<{ message: string }>(`${API_URL}/admin/commission/${id}`, body);
  }
}

// The server's own sentence when it sends one (the block message, "already paid"...).
export function commissionError(err: { error?: unknown }): string {
  const message = (err.error as { message?: unknown } | undefined)?.message;
  if (typeof message === 'string' && message.trim()) return message;
  return 'حصلت مشكلة، جرّب تاني بعد شوية.';
}
