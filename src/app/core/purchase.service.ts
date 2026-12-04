import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// The four ways the teacher accepts money. These words must match the backend exactly.
export type PaymentMethod = 'instapay' | 'vodafonCach' | 'orangeCash' | 'bankAccount';

// The teacher's numbers: where the student sends the money.
export interface PaymentInfo {
  instapay: string | null;
  vodafonCach: string | null;
  orangeCash: string | null;
  bankAccount: string | null;
  ownerName: string | null;
}

// The backend answers a join request with one of two sentences: "go and pay"
// or "your request is waiting for the teacher". This reads which one it is.
export function isWaitingForTeacher(message: string): boolean {
  return message.includes('مراجعة');
}

// Where his join request for one course stands, straight from the backend.
export type PurchaseStatus = 'NONE' | 'PENDING' | 'WAITING_APPROVAL' | 'PAID' | 'FAILED';

export interface PurchaseStatusAnswer {
  courseId: number;
  sectionId?: number | null;
  purchaseId?: number;
  amount?: number;
  status: PurchaseStatus;
  canRetry?: boolean;
  // the teacher's words when he rejected the proof (shown to the student)
  rejectionReason?: string | null;
}

// Joining a course. The money moves outside the site (InstaPay, Vodafone Cash, ...),
// so the student sends a screenshot of the transfer and the teacher approves it.
// Only after that approval does the backend enroll him.
@Injectable({ providedIn: 'root' })
export class PurchaseService {
  private http = inject(HttpClient);

  // POST /api/buy/:courseId
  // A join request. If he asked before, the backend answers with where that request
  // stands instead of opening a second one.
  // With a sectionId the request is for that one section only.
  join(courseId: number, sectionId?: number | null) {
    return this.http.post<{ message: string; amount?: number }>(`${API_URL}/buy/${courseId}`, {}, { params: this.sectionParams(sectionId) });
  }

  // PATCH /api/buy/confirm/:courseId
  // The proof: how he paid, the transfer number, and the screenshot's public_id
  // (the screenshot itself already went straight to Cloudinary, so big images work too).
  sendProof(courseId: number, method: PaymentMethod, transactionId: string, proofPublicId: string, sectionId?: number | null) {
    const form = new FormData();
    form.append('paymentMethod', method);
    form.append('transactionId', transactionId);
    form.append('proofPublicId', proofPublicId);
    return this.http.patch(`${API_URL}/buy/confirm/${courseId}`, form, { params: this.sectionParams(sectionId) });
  }

  // GET /api/buy/status/:courseId
  // Where his request stands, so the page can show the right step after a refresh.
  status(courseId: number, sectionId?: number | null) {
    return this.http.get<PurchaseStatusAnswer>(`${API_URL}/buy/status/${courseId}`, { params: this.sectionParams(sectionId) });
  }

  // ?sectionId= is only added for a section request
  private sectionParams(sectionId?: number | null): Record<string, string> {
    return sectionId ? { sectionId: String(sectionId) } : {};
  }

  // GET /api/paymentinfo/course/:courseId
  // Where to send the money. Answers 404 when the teacher has not added his numbers yet.
  paymentInfo(courseId: number) {
    return this.http.get<PaymentInfo>(`${API_URL}/paymentinfo/course/${courseId}`);
  }
}
