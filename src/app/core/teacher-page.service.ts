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

// The intro video the teacher chose, as the page needs it: a player link, never the raw paste.
export interface IntroVideo {
  provider: 'youtube' | 'vimeo';
  id: string;
  embedUrl: string;
}

// The one lesson a visitor can watch before joining, with its playable link.
export interface PublicTrial {
  id: number;
  courseId: number;
  title: string;
  description: string;
  duration: number | null;
  videoUrl: string;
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
    whatsapp: string; // digits only, empty when he hid it
    verified: boolean;
    introVideo: IntroVideo | null;
  };
  stats: { courses: number; students: number; lessons: number; rating: number | null; reviewsCount: number };
  grades: string[];
  courses: PublicCourse[];
  reviews: PublicReview[];
  trial: PublicTrial | null;
}

// What the teacher edits in Settings.
export interface MyTeacherPage {
  slug: string;
  bio: string;
  city: string;
  subject: string;
  fullName: string;
  avatar: string | null;
  whatsapp: string;
  introVideoUrl: string;
  verified: boolean;
  trialLessonId: number | null;
  trialLessonTitle: string;
}

// One lesson of his own courses, for the "free lesson" picker.
export interface MyLesson {
  id: number;
  title: string;
  type: string;
  courseId: number;
  courseTitle: string;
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

  myLessons() {
    return this.http.get<MyLesson[]>(`${API_URL}/teacher-page/me/lessons`);
  }

  update(
    changes: Partial<
      Pick<MyTeacherPage, 'slug' | 'bio' | 'city' | 'subject' | 'whatsapp' | 'introVideoUrl' | 'trialLessonId'>
    >,
  ) {
    return this.http.patch<MyTeacherPage>(`${API_URL}/teacher-page/me`, changes);
  }
}
