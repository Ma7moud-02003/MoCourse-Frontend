import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { API_URL } from './config';

// A course the teacher owns, as it shows in his list.
export interface TeacherCourse {
  id: number;
  title: string;
  createdAt?: string; // newest first is how the students page orders his courses
  describtion: string | null;
  price: number;
  discountPrice: number | null;
  thumbnail: string | null;
  isPublished: boolean;
}

// The four states a join request can be in. The backend writes them in capitals.
export type PurchaseStatus = 'PENDING' | 'WAITING_APPROVAL' | 'PAID' | 'FAILED';

// One student asking to join one of his courses.
export interface JoinRequest {
  id: number;
  status: PurchaseStatus;
  amount: number;
  transactionId: string | null;
  paymentMethod: string | null;
  thumbnail: string | null; // the screenshot the student sent as proof
  enrolledAt: string;
  suspicious?: boolean; // the backend marks anything worth a second look
  suspiciousReason?: string | null;
  user: { fullName: string; email: string };
  course: { id: number; title: string; price: number; discountPrice: number | null; thumbnail: string | null };
  section?: { id: number; title: string } | null; // set when the request is for one section only
}

// One transfer that arrived today, as shown on the "today's transfers" page.
export interface TodayTransfer {
  purchaseId: number;
  status: PurchaseStatus;
  amount: number; // what the student says he sent (the request's amount)
  expectedAmount: number; // what the course costs right now
  amountMismatch: boolean; // the two differ: the price changed after the request
  transactionId: string | null;
  paymentMethod: string | null;
  proofUrl: string | null;
  suspicious: boolean;
  suspiciousReason: string | null;
  submittedAt: string;
  student: { name: string; email: string };
  course: { id: number; title: string };
  section?: { id: number; title: string } | null;
}

export interface TodayTransfers {
  date: string; // today's date in Cairo, YYYY-MM-DD
  count: number;
  totalAmount: number; // sum of everything sent today
  paidTotal: number; // the part he already accepted
  items: TodayTransfer[];
}

// The teacher's own numbers, as the backend returns them.
// Note the field name "vodafonCach": that typo is the backend's, so we keep it on the way in.
export interface MyPaymentInfo {
  instapay: string | null;
  vodafonCach: string | null;
  orangeCash: string | null;
  bankAccount: string | null;
  ownerName: string | null;
}

// What we send when he saves his numbers. Here the backend spells it "vodafoneCash".
export interface PaymentInfoBody {
  instapay: string;
  vodafoneCash: string;
  orangeCash: string;
  bankAccount: string;
  ownerName: string;
}

// One student who joined a course.
// One lesson in a student's record.
export interface StudentLesson {
  sectionId: number;
  sectionTitle: string;
  lessonId: number;
  title: string;
  completed: boolean;
  lastPosition: number;
}

export interface StudentLessons {
  totalLessons: number;
  completedLessons: number;
  persentage: number;
  lessons: StudentLesson[];
}

// The results of one exam: the students who took it, and those who did not start it.
export interface ExamResults {
  totalMarks: number;
  passMark: number;
  attempts: {
    student: { id: number };
    status: string; // submitted or in_progress ...
    score: number | null;
    percentage: number | null;
    passed: boolean | null;
  }[];
}

export interface CourseStudent {
  id: number;
  enrolledAt: string;
  status: string; // in_progress or completed
  suspendedAt?: string | null; // set when the teacher stopped this student from opening the course
  // the student's own phone and his guardian's WhatsApp number: contact data the teacher needs to reach them
  user: { id: number; fullName: string; avatar: string | null; phone?: string | null; guardianWhatsapp?: string | null };
}

// Everything the teacher area needs: his courses, the join requests, and his payment numbers.
@Injectable({ providedIn: 'root' })
export class TeacherService {
  private http = inject(HttpClient);

  // GET /api/course/ins/myCourses
  myCourses() {
    return this.http.get<TeacherCourse[]>(`${API_URL}/course/ins/myCourses`);
  }

  // GET /api/buy/myPurchases?status=... — the join requests on his courses
  joinRequests(status?: PurchaseStatus) {
    const params = status ? new HttpParams().set('status', status) : new HttpParams();
    return this.http.get<JoinRequest[]>(`${API_URL}/buy/myPurchases`, { params });
  }

  // GET /api/buy/today — every transfer proof that arrived today, with the day's totals
  todayTransfers() {
    return this.http.get<TodayTransfers>(`${API_URL}/buy/today`);
  }

  // PATCH /api/buy/update/:id — the teacher accepts (PAID) or refuses (FAILED) one request.
  // Accepting is what enrolls the student, so this is the step that opens the course for him.
  // reason: why the proof was rejected, so the student reads it on the course page
  decide(requestId: number, status: 'PAID' | 'FAILED', reason?: string) {
    const body: { status: 'PAID' | 'FAILED'; reason?: string } = { status };
    if (status === 'FAILED' && reason?.trim()) body.reason = reason.trim();
    return this.http.patch(`${API_URL}/buy/update/${requestId}`, body);
  }

  // GET /api/paymentinfo/my — 404 until he saves his numbers for the first time
  myPaymentInfo() {
    return this.http.get<MyPaymentInfo>(`${API_URL}/paymentinfo/my`);
  }

  // POST /api/paymentinfo (first time) or PATCH /api/paymentinfo/update (after that)
  savePaymentInfo(info: PaymentInfoBody, alreadySaved: boolean) {
    if (alreadySaved) return this.http.patch(`${API_URL}/paymentinfo/update`, info);
    return this.http.post(`${API_URL}/paymentinfo`, info);
  }

  // GET /api/enrollment/students/:courseId
  // When nobody joined yet, the backend answers with an object (not a list), so we turn that into [].
  students(courseId: number) {
    return this.http
      .get<CourseStudent[] | { messsage: string }>(`${API_URL}/enrollment/students/${courseId}`)
      .pipe(map((answer) => (Array.isArray(answer) ? answer : [])));
  }

  // GET /api/enrollment/course/studentsCount/:courseId — how many students joined one course.
  // Shown on the course chips of the students page, so he can see which course his students are in.
  studentsCount(courseId: number) {
    return this.http.get<number>(`${API_URL}/enrollment/course/studentsCount/${courseId}`);
  }

  // PATCH /api/enrollment/suspend/:courseId/:studentId (or unsuspend): stop or allow one student in one course
  setSuspended(courseId: number, studentId: number, suspended: boolean) {
    const action = suspended ? 'suspend' : 'unsuspend';
    return this.http.patch<{ suspended: boolean; suspendedAt: string | null }>(
      `${API_URL}/enrollment/${action}/${courseId}/${studentId}`,
      {},
    );
  }

  // PATCH /api/enrollment/cancel/:courseId/:studentId — the teacher takes back a subscription he had
  // accepted (the money never arrived, a copied receipt, a refund). The access goes and the student is
  // out of the course; the reason is required because he reads it on his request.
  cancelSubscription(courseId: number, studentId: number, reason: string) {
    return this.http.patch<{ message: string; cancelled: number; enrollmentRemoved: boolean }>(
      `${API_URL}/enrollment/cancel/${courseId}/${studentId}`,
      { reason: reason.trim() },
    );
  }

  // GET /api/progress/instractor/course_progress/:courseId/:studentId — how far one student got in the course
  studentProgress(courseId: number, studentId: number) {
    return this.http.get<{ totalLesoons: number; completedLessons: number; persentage: number }>(
      `${API_URL}/progress/instractor/course_progress/${courseId}/${studentId}`,
    );
  }

  // GET /api/progress/instractor/lessons_progress/:courseId/:studentId — every lesson with done or not
  studentLessons(courseId: number, studentId: number) {
    return this.http.get<StudentLessons>(
      `${API_URL}/progress/instractor/lessons_progress/${courseId}/${studentId}`,
    );
  }

  // GET /api/quiz-attempt/exam/:examId/results — who took the exam and who did not
  examResults(examId: number) {
    return this.http.get<ExamResults>(`${API_URL}/quiz-attempt/exam/${examId}/results`);
  }
}
