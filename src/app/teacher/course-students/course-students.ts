import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CourseService } from '../../core/course.service';
import { errorMessage } from '../../core/error-message';
import { CourseStudent, TeacherService } from '../../core/teacher.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { PageHero } from '../../shared/page-hero/page-hero';
import { realAvatar } from '../../core/avatar';

// The students who joined one course of the teacher.
@Component({
  selector: 'app-course-students',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt],
  templateUrl: './course-students.html',
})
export class CourseStudents implements OnInit {
  readonly realAvatar = realAvatar;
  private route = inject(ActivatedRoute);
  private teacher = inject(TeacherService);
  private courses = inject(CourseService);

  private courseId = 0;
  courseTitle = signal('');
  busy = signal<number | null>(null);
  problem = signal('');
  students = signal<CourseStudent[]>([]);
  loading = signal(true);
  failed = signal(false);

  ngOnInit() {
    const courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courseId = courseId;
    this.courses.details(courseId).subscribe({
      next: (course) => this.courseTitle.set(course.title),
      error: () => this.courseTitle.set(''),
    });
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
  toggleSuspend(student: CourseStudent) {
    const stop = !student.suspendedAt;
    if (stop && !confirm(`توقّف ${student.user.fullName} من الكورس؟ مش هيقدر يفتح الدروس لحد ما ترجّعه.`)) return;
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

  joined(iso: string): string {
    return new Date(iso).toLocaleDateString('ar-EG', { dateStyle: 'medium' });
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
