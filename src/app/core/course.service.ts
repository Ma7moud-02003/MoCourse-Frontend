import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from './config';

// The school grades the backend knows. We write them exactly as it does.
export type CourseLevel =
  | 'prep_1' | 'prep_2' | 'prep_3'
  | 'secondary_1' | 'secondary_2' | 'secondary_3';

// One list for every screen: the value we send and the Arabic name we show.
export const COURSE_LEVELS: { value: CourseLevel; label: string }[] = [
  { value: 'prep_1', label: 'أولى إعدادي' },
  { value: 'prep_2', label: 'تانية إعدادي' },
  { value: 'prep_3', label: 'تالتة إعدادي' },
  { value: 'secondary_1', label: 'أولى ثانوي' },
  { value: 'secondary_2', label: 'تانية ثانوي' },
  { value: 'secondary_3', label: 'تالتة ثانوي' },
];

// Old courses made before grades existed have no level (null).
export function levelLabel(level: string | null | undefined): string {
  return COURSE_LEVELS.find((item) => item.value === level)?.label ?? 'غير محدد';
}

// One course as GET /api/course/all sends it.
// Note the name "Instractor" with that spelling: the backend sends it like this,
// so we keep the same spelling here or the data will not arrive.
// One teacher as GET /api/teacher-page sends it (public data only).
export interface TeacherCard {
  fullName: string;
  avatar: string | null;
  slug: string;
  subject: string;
  // the "موثّق" mark an admin gave him
  verified?: boolean;
}

export interface CourseCard {
  id: number;
  title: string;
  price: number;
  discountPrice: number | null;
  thumbnail: string;
  createdAt: string;
  category: { id?: number; name: string } | null;
  Instractor: { id: number; fullName: string; avatar: string | null; slug?: string | null } | null;
}

// Every list in the backend answers with this same shape
// (see pageResult in the backend file src/utils/pagination.ts).
export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// What GET /api/course/details/:id sends back: the whole course page needs this one,
// plus two flags that tell us what this student is allowed to see.
export interface CourseDetails extends CourseCard {
  describtion: string;
  duration: number;
  level: CourseLevel | null;
  covers: string[];
  requirements: string[];
  isPublished: boolean;
  quizzes: { id: number; title: string; isPublished: boolean }[];
  sellMode?: SellMode; // how the course is sold; old answers may not have it
  isEnrolled: boolean; // a student who already joined the course
  canAccess: boolean; // the teacher who owns it (or an admin)
  // The teacher closed the course: only then are certificates given to the students who
  // finished every lesson. While it is false a finished student just waits for him.
  isFinished?: boolean;
  finishedAt?: string | null;
  // The teacher's WhatsApp group. The backend gives it only to the course's teacher, an admin and enrolled students.
  whatsappGroupUrl?: string | null;
}

// What the page can filter by. Everything is optional: what we do not send, the backend ignores.
export interface CourseFilters {
  title?: string;
  level?: CourseLevel | '';
  categoryId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  page?: number;
  limit?: number;
}

// What a teacher fills in to open a new course. The thumbnail travels as a file,
// so it is kept apart from these fields.
// How the teacher sells a course: the whole course, section by section, or both.
export type SellMode = 'COURSE' | 'SECTION' | 'BOTH';

export interface NewCourse {
  sellMode?: SellMode;
  // empty text removes the group link on update; the backend checks it is a real WhatsApp link
  whatsappGroupUrl?: string;
  title: string;
  describtion: string;
  price: number;
  discountPrice: number | null;
  duration: number;
  level: CourseLevel;
  categoryId: number;
  covers: string[];
  requirements: string[];
}

// A category the course can belong to.
export interface Category {
  id: number;
  name: string;
}

// One place that knows how to talk to the courses part of the backend.
@Injectable({ providedIn: 'root' })
export class CourseService {
  private http = inject(HttpClient);

  // GET /api/course/all — needs a logged-in user; the interceptor adds the token for us.
  list(filters: CourseFilters = {}) {
    let params = new HttpParams();

    // Only send the filters the user really chose, so the URL stays clean
    // (and an empty search box does not turn into title=).
    const title = filters.title?.trim();
    if (title) params = params.set('title', title);
    if (filters.level) params = params.set('level', filters.level);
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId);
    if (filters.minPrice) params = params.set('minPrice', filters.minPrice);
    if (typeof filters.maxPrice === 'number') params = params.set('maxPrice', filters.maxPrice);

    params = params.set('page', filters.page ?? 1).set('limit', filters.limit ?? 9);

    return this.http.get<Page<CourseCard>>(`${API_URL}/course/all`, { params });
  }

  // GET /api/category/all — the list a teacher picks from when he opens a course
  categories() {
    return this.http.get<Category[]>(`${API_URL}/category/all`);
  }

  // GET /api/teacher-page — the teachers shown on the home page
  teachers() {
    return this.http.get<TeacherCard[]>(`${API_URL}/teacher-page`);
  }

  // POST /api/course — a new course. The picture was already uploaded straight to Cloudinary
  // (direct upload), so only its public_id travels here and big images never hit the API limit.
  create(course: NewCourse, thumbnailPublicId: string) {
    const form = new FormData();
    form.append('title', course.title);
    form.append('describtion', course.describtion);
    form.append('price', String(course.price));
    if (course.sellMode) form.append('sellMode', course.sellMode);
    form.append('duration', String(course.duration));
    form.append('level', course.level);
    form.append('categoryId', String(course.categoryId));
    if (course.whatsappGroupUrl) form.append('whatsappGroupUrl', course.whatsappGroupUrl);
    // a new course has no lessons, so it always starts as a draft: the backend refuses to publish an
    // empty course. He publishes it from the content page once it has a lesson with real content.
    if (course.discountPrice) form.append('discountPrice', String(course.discountPrice));
    // these two are lists on the backend, so each line is sent as its own field.
    // The name ends with [] so that a list with ONE line is still read as a list.
    for (const cover of course.covers) form.append('covers[]', cover);
    for (const requirement of course.requirements) form.append('requirements[]', requirement);
    form.append('thumbnailPublicId', thumbnailPublicId);

    return this.http.post<CourseDetails>(`${API_URL}/course`, form);
  }

  // PATCH /api/course/update/:id — changes a course. The picture is optional:
  // when he did not pick a new one, the old one stays.
  // The backend cannot clear a discount, so an empty discount keeps the old one.
  update(id: number, course: NewCourse, thumbnailPublicId: string | null, isPublished?: boolean) {
    const form = new FormData();
    form.append('title', course.title);
    form.append('describtion', course.describtion);
    form.append('price', String(course.price));
    if (course.sellMode) form.append('sellMode', course.sellMode);
    form.append('duration', String(course.duration));
    form.append('level', course.level);
    form.append('categoryId', String(course.categoryId));
    // sent whenever the form has the box (empty text removes the link); a caller that does not know it leaves the link alone
    if (course.whatsappGroupUrl !== undefined) form.append('whatsappGroupUrl', course.whatsappGroupUrl);
    if (course.discountPrice) form.append('discountPrice', String(course.discountPrice));
    for (const cover of course.covers) form.append('covers[]', cover);
    for (const requirement of course.requirements) form.append('requirements[]', requirement);
    if (thumbnailPublicId) form.append('thumbnailPublicId', thumbnailPublicId);
    // the update (unlike the create) understands "false", so this is how a course becomes a draft
    if (isPublished !== undefined) form.append('isPublished', String(isPublished));

    return this.http.patch<CourseDetails>(`${API_URL}/course/update/${id}`, form);
  }

  // PATCH /api/course/update/:id with only isPublished — the publish button on the content page.
  // The backend refuses (400) when the course has no lesson with real content yet.
  setPublished(id: number, isPublished: boolean) {
    const form = new FormData();
    form.append('isPublished', String(isPublished));
    return this.http.patch<CourseDetails>(`${API_URL}/course/update/${id}`, form);
  }

  // PATCH /api/course/finish/:id — the teacher ends the course: every student who finished
  // every lesson becomes completed and gets his certificate in the same moment.
  finish(id: number) {
    return this.http.patch<{ message: string; completedStudents: number }>(
      `${API_URL}/course/finish/${id}`,
      {},
    );
  }

  // PATCH /api/course/reopen/:id — the teacher opens it again to add lessons. The certificates
  // already given are taken back, and the finished students go back to learning.
  reopen(id: number) {
    return this.http.patch<{ message: string; revokedCertificates: number }>(
      `${API_URL}/course/reopen/${id}`,
      {},
    );
  }

  // DELETE /api/course/delete/:id — the teacher removes a course.
  // A course with students or requests on it is hidden instead of deleted, and the answer says so:
  // his students keep their access, and nobody new sees it.
  remove(id: number) {
    return this.http.delete<{ deleted: boolean; hidden: boolean; message: string }>(
      `${API_URL}/course/delete/${id}`,
    );
  }

  // GET /api/course/details/:id — everything one course page needs in one answer.
  // A draft course answers 404 unless we own it or already joined it.
  details(id: number) {
    return this.http.get<CourseDetails>(`${API_URL}/course/details/${id}`);
  }
}
