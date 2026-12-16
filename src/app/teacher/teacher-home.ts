import { HttpErrorResponse } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService, TeacherLastInfo, TeacherNumbers } from '../core/dashboard.service';
import { ConfirmService } from '../core/confirm.service';
import { CourseService } from '../core/course.service';
import { errorMessage } from '../core/error-message';
import {
  JoinRequest,
  TeacherCourse,
  TeacherService,
} from '../core/teacher.service';
import { UserService } from '../core/user.service';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { PushService } from '../core/push.service';
import { CourseReport, ReportsService } from '../core/reports.service';

// Where a teacher lands after login: his courses, the students asking to join them,
// and the payment numbers his students need.
@Component({
  selector: 'app-teacher-home',
  imports: [RouterLink, AppHeader, AppFooter, DecimalPipe],
  templateUrl: './teacher-home.html',
  styleUrl: './teacher-home.css',
})
export class TeacherHome implements OnInit {
  private teacher = inject(TeacherService);
  private dashboard = inject(DashboardService);
  private user = inject(UserService);
  private courseApi = inject(CourseService);
  private confirms = inject(ConfirmService);
  private push = inject(PushService);
  private reports = inject(ReportsService);

  // the greeting, the numbers and the two small boxes
  name = signal('');
  numbers = signal<TeacherNumbers | null>(null);
  last = signal<TeacherLastInfo | null>(null);

  // the requests where he ticked "I checked the money arrived"; accepting needs the tick
  confirmed = signal<Set<number>>(new Set());

  courses = signal<TeacherCourse[]>([]);
  // the numbers under each course title, from the teacher's own report (one call for all courses)
  courseNumbers = signal<Record<number, CourseReport>>({});
  menuFor = signal<number | null>(null);
  coursesLoading = signal(true);
  // which course is being removed right now, and what the backend answered
  deleting = signal<number | null>(null);
  courseNote = signal('');

  requests = signal<JoinRequest[]>([]);
  requestsLoading = signal(true);
  requestsNote = signal('');

  // which request is being answered right now, so its two buttons can say "بنحفظ..."
  deciding = signal<number | null>(null);
  decideNote = signal('');

  ngOnInit() {
    // one call gives every course its students, its money and how far its students got
    this.reports.teacher('all').subscribe({
      next: (report) => {
        const map: Record<number, CourseReport> = {};
        for (const course of report.courses) map[course.id] = course;
        this.courseNumbers.set(map);
      },
      error: () => undefined,
    });
    // where a teacher lands after login: ask for the phone notifications once per device
    this.push.promptOnce();
    this.user.me().subscribe({ next: (r) => this.name.set(r.personalInfo.fullName ?? '') });
    this.dashboard.teacherNumbers().subscribe({ next: (n) => this.numbers.set(n) });
    this.dashboard.teacherLastInfo().subscribe({ next: (l) => this.last.set(l) });
    this.loadCourses();
    this.loadRequests();
  }

  toggleConfirmed(id: number) {
    this.confirmed.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  loadCourses() {
    this.coursesLoading.set(true);
    this.teacher.myCourses().subscribe({
      next: (list) => {
        this.courses.set(list);
        this.coursesLoading.set(false);
      },
      error: () => {
        this.courses.set([]);
        this.coursesLoading.set(false);
      },
    });
  }

  // The requests waiting for his answer. Those are the only ones he can act on,
  // so they are the only ones we ask for.
  loadRequests() {
    this.requestsLoading.set(true);
    this.requestsNote.set('');
    this.teacher.joinRequests('WAITING_APPROVAL').subscribe({
      next: (list) => {
        this.requests.set(list);
        this.requestsLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.requestsLoading.set(false);
        this.requestsNote.set(
          err.status === 403 ? 'الصفحة دي للمدرّسين بس.' : errorMessage(err),
        );
      },
    });
  }

  // Accepting the request is what enrolls the student in the course.
  decide(request: JoinRequest, status: 'PAID' | 'FAILED') {
    this.deciding.set(request.id);
    this.decideNote.set('');

    this.teacher.decide(request.id, status).subscribe({
      next: () => {
        this.deciding.set(null);
        // it leaves the waiting list either way: accepted (the student is in) or refused
        this.requests.update((list) => list.filter((item) => item.id !== request.id));
      },
      error: (err: HttpErrorResponse) => {
        this.deciding.set(null);
        this.decideNote.set(errorMessage(err));
      },
    });
  }

  // Removing a course. The backend deletes it when nothing hangs on it, and hides it when students
  // or requests do: they keep their access, nobody new finds it. Both answers are shown as they are.
  toggleMenu(id: number) {
    this.menuFor.set(this.menuFor() === id ? null : id);
  }

  numbersOf(id: number): CourseReport | null {
    return this.courseNumbers()[id] ?? null;
  }

  async removeCourse(course: TeacherCourse) {
    const sure = await this.confirms.ask({
      message: `تحذف «${course.title}»؟\n\nلو عليه طلاب أو طلبات مش هيتحذف — هيتخبّى: طلابك بيفضلوا فاتحينه، ومش هيظهر لحد جديد.`,
      danger: true,
    });
    if (!sure) return;
    this.deleting.set(course.id);
    this.courseNote.set('');
    this.courseApi.remove(course.id).subscribe({
      next: (answer) => {
        this.deleting.set(null);
        if (answer.deleted) {
          this.courses.update((list) => list.filter((c) => c.id !== course.id));
          this.courseNote.set(`«${course.title}» اتحذف خالص.`);
        } else {
          // hidden, not deleted: it stays on his list as a draft and his students keep it
          this.courses.update((list) =>
            list.map((c) => (c.id === course.id ? { ...c, isPublished: false } : c)),
          );
          this.courseNote.set(
            `«${course.title}» عليه طلاب أو طلبات، فاتخبّى مش اتحذف. طلابك بيفضلوا فاتحينه، ومش هيظهر لحد جديد. تقدر تنشره تاني من صفحة التعديل.`,
          );
        }
      },
      error: (err: HttpErrorResponse) => {
        this.deleting.set(null);
        this.courseNote.set(errorMessage(err));
      },
    });
  }

  // What the request status means, in one plain line.
  statusText(status: string): string {
    if (status === 'WAITING_APPROVAL') return 'مستني موافقتك';
    if (status === 'PAID') return 'مقبول';
    if (status === 'FAILED') return 'مرفوض';
    return 'لسه مادفعش';
  }

  // The Arabic name of the way the student says he paid.
  methodText(method: string | null): string {
    if (method === 'instapay') return 'إنستاباي';
    if (method === 'vodafonCach') return 'فودافون كاش';
    if (method === 'orangeCash') return 'أورنج كاش';
    if (method === 'bankAccount') return 'تحويل بنكي';
    return 'مش محدد';
  }
}
