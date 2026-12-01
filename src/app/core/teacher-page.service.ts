import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// One course on the public teacher page (GET /api/teacher-page/:slug).
export interface PublicCourse {
  id: number;
  title: string;
  thumbnail: string | null;
  price: number;
  discountPrice: number | null;
  duration: number; // hours
  level: string | null;
  students: number;
  lessons: number;
  reviewsCount: number;
  rating: number | null;
}

export interface PublicReview {
  rating: number;
  comment: string;
  studentName: string;
  level: string | null;
  courseTitle: string;
}

export interface PublicTeacherPage {
  teacher: {
    fullName: string;
    slug: string;
    avatar: string | null;
    bio: string;
    city: string;
    subject: string;
    joinedAt: string;
  };
  stats: { courses: number; students: number; lessons: number; rating: number | null; reviewsCount: number };
  grades: string[];
  courses: PublicCourse[];
  reviews: PublicReview[];
}

// What the teacher edits in Settings.
export interface MyTeacherPage {
  slug: string;
  bio: string;
  city: string;
  subject: string;
  fullName: string;
  avatar: string | null;
}

@Injectable({ providedIn: 'root' })
export class TeacherPageService {
  private http = inject(HttpClient);

  // public: works without a login
  show(slug: string) {
    return this.http.get<PublicTeacherPage>(`${API_URL}/teacher-page/${encodeURIComponent(slug)}`);
  }

  mine() {
    return this.http.get<MyTeacherPage>(`${API_URL}/teacher-page/me`);
  }

  update(changes: Partial<Pick<MyTeacherPage, 'slug' | 'bio' | 'city' | 'subject'>>) {
    return this.http.patch<MyTeacherPage>(`${API_URL}/teacher-page/me`, changes);
  }
}
