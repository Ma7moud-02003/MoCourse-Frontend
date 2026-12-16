import { HttpErrorResponse } from '@angular/common/http';
import { map } from 'rxjs';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ConfirmService } from '../../core/confirm.service';
import { CourseService } from '../../core/course.service';
import { errorMessage } from '../../core/error-message';
import { CourseStudent, TeacherService } from '../../core/teacher.service';
import { CourseInviteService, PendingInvites } from '../../core/course-invite.service';
import { UserService } from '../../core/user.service';
import { GuardianMessage } from '../guardian-message/guardian-message';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';
import { realAvatar } from '../../core/avatar';

// The students who joined one course of the teacher.
@Component({
  selector: 'app-course-students',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt, GuardianMessage],
  templateUrl: './course-students.html',
})
export class CourseStudents implements OnInit {
  readonly realAvatar = realAvatar;
  private route = inject(ActivatedRoute);
  private teacher = inject(TeacherService);
  private confirms = inject(ConfirmService);
  private courses = inject(CourseService);
  private inviteService = inject(CourseInviteService);
  private users = inject(UserService);

  private courseId = 0;
  courseTitle = signal('');
  busy = signal<number | null>(null);
  problem = signal('');
  students = signal<CourseStudent[]>([]);
  loading = signal(true);
  failed = signal(false);
  // his own name, so the ready message to a guardian says who is writing
  teacherName = signal('');

  ngOnInit() {
    const courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courseId = courseId;
    this.courses.details(courseId).subscribe({
      next: (course) => this.courseTitle.set(course.title),
      error: () => this.courseTitle.set(''),
    });
    this.users.me().subscribe({
      next: (me) => this.teacherName.set(me.personalInfo?.fullName ?? ''),
      error: () => this.teacherName.set(''),
    });
    this.ngOnInitInvites();
    this.teacher.students(courseId).subscribe({
      next: (list) => {
        this.students.set(list);
        this.loading.set(false);
      },
      // the backend answers 404 for a course that is not his
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  // Stop (or allow again) one student, for example after his video was shared. Asks first when stopping.
  async toggleSuspend(student: CourseStudent) {
    const stop = !student.suspendedAt;
    if (stop) {
      const sure = await this.confirms.ask({
        message: `توقّف ${student.user.fullName} من الكورس؟ مش هيقدر يفتح الدروس لحد ما ترجّعه.`,
        danger: true,
      });
      if (!sure) return;
    }
    this.busy.set(student.user.id);
    this.problem.set('');
    this.teacher.setSuspended(this.courseId, student.user.id, stop).subscribe({
      next: (answer) => {
        this.students.update((list) =>
          list.map((s) => (s.id === student.id ? { ...s, suspendedAt: answer.suspendedAt } : s)),
        );
        this.busy.set(null);
      },
      error: () => {
        this.busy.set(null);
        this.problem.set('معرفناش ننفّذ الطلب. جرّب تاني.');
      },
    });
  }

  // ===== Adding a student for free by email =====
  inviteEmail = signal('');
  inviteBusy = signal(false);
  inviteNote = signal<{ ok: boolean; text: string } | null>(null);
  pending = signal<PendingInvites | null>(null);

  ngOnInitInvites() {
    this.inviteService.list(this.courseId).subscribe({
      next: (list) => this.pending.set(list),
      error: () => this.pending.set(null),
    });
  }

  invite() {
    const email = this.inviteEmail().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.inviteNote.set({ ok: false, text: 'اكتب إيميل صح، مثلاً name@gmail.com' });
      return;
    }
    this.inviteBusy.set(true);
    this.inviteNote.set(null);
    this.inviteService.invite(this.courseId, email).subscribe({
      next: (result) => {
        this.inviteBusy.set(false);
        this.inviteNote.set({ ok: true, text: result.message });
        this.inviteEmail.set('');
        if (result.enrolled) {
          // he is in the course now, so he belongs on the list
          this.teacher.students(this.courseId).subscribe({
            next: (list) => this.students.set(list),
          });
        } else {
          this.ngOnInitInvites();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.inviteBusy.set(false);
        this.inviteNote.set({ ok: false, text: errorMessage(err) });
      },
    });
  }

  // how far one student got, asked for only when the teacher opens the guardian message
  progressLoader(studentId: number) {
    return () => this.teacher.studentProgress(this.courseId, studentId).pipe(
      map((p) => p.persentage),
    );
  }

  joined(iso: string): string {
    return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { dateStyle: 'medium' });
  }

  // Cancelling a subscription he had accepted: which student, and why. The reason is required
  // because the student reads it, and he can ask to join again afterwards.
  cancelFor = signal<number | null>(null);
  cancelReason = signal('');
  note = signal('');

  startCancel(student: CourseStudent) {
    this.cancelFor.set(student.user.id);
    this.cancelReason.set('');
    this.problem.set('');
  }

  cancelCancel() {
    this.cancelFor.set(null);
    this.cancelReason.set('');
  }

  cancelSubscription(student: CourseStudent) {
    const reason = this.cancelReason().trim();
    if (!reason) {
      this.problem.set('اكتب سبب إلغاء الاشتراك، الطالب هيشوفه.');
      return;
    }
    this.busy.set(student.user.id);
    this.problem.set('');
    this.note.set('');
    this.teacher.cancelSubscription(this.courseId, student.user.id, reason).subscribe({
      next: () => {
        this.busy.set(null);
        this.cancelFor.set(null);
        this.cancelReason.set('');
        // he is out of the course, so he leaves this list
        this.students.update((list) => list.filter((s) => s.id !== student.id));
        this.note.set(`اشتراك ${student.user.fullName} اتلغى، وخرج من الكورس.`);
      },
      error: (err: HttpErrorResponse) => {
        this.busy.set(null);
        this.problem.set(errorMessage(err));
      },
    });
  }
}
