import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';
import { PaymentInfo, PaymentMethod, PurchaseStatus } from './purchase.service';

// The teacher shown next to a book: only his name and photo.
export interface BookTeacher {
  id: number;
  fullName: string;
  avatar: string | null;
  slug: string | null;
}

// One book in the library list.
export interface Book {
  id: number;
  title: string;
  description: string | null;
  coverUrl: string | null;
  pdfBytes: number;
  createdAt: string;
  // the course the book belongs to: its students are the only ones who see it
  courseId: number | null;
  courseTitle: string | null;
  // the price in whole pounds. null (or 0) = free
  price: number | null;
  // a priced book this student has not bought yet: the reader asks him to pay first
  locked?: boolean;
  // the teacher's own list: false when the file was uploaded before PDFs were protected, so it cannot be priced
  fileProtected?: boolean;
  teacher?: BookTeacher; // not sent on the teacher's own list
}

// One book opened for reading: the same, with the address of the PDF when he may read it.
export interface BookToRead extends Book {
  locked: boolean;
  pdfUrl?: string;
}

// What the teacher sends after both files reached Cloudinary.
export interface NewBook {
  title: string;
  description?: string;
  courseId: number;
  price?: number;
  pdfPublicId: string;
  coverPublicId?: string;
}

// What he can change after the book is in the library.
export interface BookChanges {
  title?: string;
  description?: string;
  courseId?: number;
  price?: number | null;
}

// Where his request to buy one book stands, straight from the backend.
export interface BookPurchaseStatus {
  bookId: number;
  purchaseId?: number;
  status: PurchaseStatus;
  amount?: number;
  price: number | null;
  canRetry?: boolean;
  rejectionReason?: string | null;
}

// One book sale as the teacher sees it on "كتبي".
export interface BookSale {
  id: number;
  status: PurchaseStatus;
  amount: number;
  paymentMethod: PaymentMethod | null;
  transactionId: string | null;
  thumbnail: string | null; // the screenshot the student sent
  submittedAt: string | null;
  suspicious: boolean;
  suspiciousReason: string | null;
  rejectionReason: string | null;
  user: { id: number | null; fullName: string; email: string };
  book: { id: number; title: string };
}

// مكتبة الكتب: a teacher puts a book on one of his courses, and its students read it.
// A free book opens for anyone in that course; a priced one is bought the same manual way a course is.
@Injectable({ providedIn: 'root' })
export class BookService {
  private http = inject(HttpClient);

  // GET /api/books: the books of the courses he is in, newest first
  list() {
    return this.http.get<Book[]>(`${API_URL}/books`);
  }

  // GET /api/books/mine: the books the teacher added, with their course and price
  mine() {
    return this.http.get<Book[]>(`${API_URL}/books/mine`);
  }

  // GET /api/books/:id: one book with its PDF address (locked when it is priced and not bought)
  get(id: number) {
    return this.http.get<BookToRead>(`${API_URL}/books/${id}`);
  }

  // POST /api/books: put a book in the library (the files were uploaded straight to Cloudinary first)
  create(book: NewBook) {
    return this.http.post<Book>(`${API_URL}/books`, book);
  }

  // PATCH /api/books/:id: change its course, its price, its title or its description
  update(id: number, changes: BookChanges) {
    return this.http.patch<Book>(`${API_URL}/books/${id}`, changes);
  }

  // DELETE /api/books/:id: take it out of the library (its files go too)
  remove(id: number) {
    return this.http.delete<{ deleted: boolean }>(`${API_URL}/books/${id}`);
  }

  // GET /api/books/:id/paymentinfo: where to send the money for one paid book
  paymentInfo(id: number) {
    return this.http.get<PaymentInfo>(`${API_URL}/books/${id}/paymentinfo`);
  }

  // POST /api/books/:id/buy: ask to buy one paid book
  buy(id: number) {
    return this.http.post<{ message: string; amount?: number }>(`${API_URL}/books/${id}/buy`, {});
  }

  // PATCH /api/books/:id/buy/confirm: the transfer number and the screenshot's public_id
  sendProof(id: number, method: PaymentMethod, transactionId: string, proofPublicId: string) {
    const form = new FormData();
    form.append('paymentMethod', method);
    form.append('transactionId', transactionId);
    form.append('proofPublicId', proofPublicId);
    return this.http.patch(`${API_URL}/books/${id}/buy/confirm`, form);
  }

  // GET /api/books/:id/buy/status: where his request stands, so a refresh does not lose his place
  status(id: number) {
    return this.http.get<BookPurchaseStatus>(`${API_URL}/books/${id}/buy/status`);
  }

  // GET /api/book-purchases?status=: the book sales waiting for the teacher (or the ones he decided)
  sales(status?: PurchaseStatus) {
    const params = status ? new HttpParams().set('status', status) : new HttpParams();
    return this.http.get<BookSale[]>(`${API_URL}/book-purchases`, { params });
  }

  // PATCH /api/book-purchases/:id: accept (PAID) or refuse (FAILED) one sale
  decideSale(id: number, status: 'PAID' | 'FAILED', reason?: string) {
    const body: { status: 'PAID' | 'FAILED'; reason?: string } = { status };
    if (status === 'FAILED' && reason?.trim()) body.reason = reason.trim();
    return this.http.patch(`${API_URL}/book-purchases/${id}`, body);
  }
}
