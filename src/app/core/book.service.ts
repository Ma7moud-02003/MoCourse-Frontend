import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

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
  teacher?: BookTeacher; // not sent on the teacher's own list
}

// One book opened for reading: the same, with the address of the PDF.
export interface BookToRead extends Book {
  pdfUrl: string;
}

// What the teacher sends after both files reached Cloudinary.
export interface NewBook {
  title: string;
  description?: string;
  pdfPublicId: string;
  coverPublicId?: string;
}

// مكتبة الكتب: a teacher adds a PDF, every logged-in user reads it.
@Injectable({ providedIn: 'root' })
export class BookService {
  private http = inject(HttpClient);

  // GET /api/books: the whole library, newest first
  list() {
    return this.http.get<Book[]>(`${API_URL}/books`);
  }

  // GET /api/books/mine: the books the teacher added
  mine() {
    return this.http.get<Book[]>(`${API_URL}/books/mine`);
  }

  // GET /api/books/:id: one book with its PDF address
  get(id: number) {
    return this.http.get<BookToRead>(`${API_URL}/books/${id}`);
  }

  // POST /api/books: put a book in the library (the files were uploaded straight to Cloudinary first)
  create(book: NewBook) {
    return this.http.post<Book>(`${API_URL}/books`, book);
  }

  // DELETE /api/books/:id: take it out of the library (its files go too)
  remove(id: number) {
    return this.http.delete<{ deleted: boolean }>(`${API_URL}/books/${id}`);
  }
}
