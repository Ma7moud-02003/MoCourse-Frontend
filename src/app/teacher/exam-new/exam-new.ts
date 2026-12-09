import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CourseService } from '../../core/course.service';
import { ExamService } from '../../core/exam.service';
import { examResultSwitchOn, examSaveError } from '../../core/exam-display';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';

// The page for making a new exam. When it is saved the teacher lands on the exam's
// own page, where he adds the questions.
@Component({
  selector: 'app-exam-new',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './exam-new.html',
})
export class ExamNew implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private exams = inject(ExamService);
  private courses = inject(CourseService);
  private toast = inject(ToastService);

  courseId = 0;
  courseTitle = signal('');

  title = signal('');
  description = signal('');
  passMark = signal('50');
  timeLimit = signal(''); // minutes for each student; empty = the whole open window
  opensAt = signal(''); // what the date field gives us, like 2026-12-01T09:00
  closesAt = signal('');
  // on for a new exam: the student sees his score the moment he submits
  showResultImmediately = signal(examResultSwitchOn(null));
  examError = signal('');
  creating = signal(false);

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courses.details(this.courseId).subscribe({
      next: (course) => this.courseTitle.set(course.title),
      error: () => this.courseTitle.set(''),
    });
  }

  // "2026-12-01T09:00" is read as the browser's local time and sent as a full UTC time.
  private toIso(local: string): string {
    return new Date(local).toISOString();
  }

  createExam() {
    const title = this.title().trim();
    const passMark = Number(this.passMark());
    if (title.length < 3 || title.length > 150) {
      this.examError.set('اسم الامتحان لازم يكون بين 3 و150 حرف.');
      return;
    }
    if (this.passMark() === '' || passMark < 0 || passMark > 100) {
      this.examError.set('درجة النجاح لازم تكون بين 0 و100.');
      return;
    }
    const minutes = Number(this.timeLimit());
    if (this.timeLimit() !== '' && (!Number.isInteger(minutes) || minutes < 1)) {
      this.examError.set('مدة الامتحان لازم تكون عدد دقايق صحيح من 1 فوق، أو سيبها فاضية.');
      return;
    }
    if (!this.opensAt() || !this.closesAt()) {
      this.examError.set('حدد وقت فتح الامتحان ووقت قفله.');
      return;
    }
    const opens = new Date(this.opensAt());
    const closes = new Date(this.closesAt());
    if (closes <= opens) {
      this.examError.set('وقت القفل لازم يكون بعد وقت الفتح.');
      return;
    }
    if (closes <= new Date()) {
      this.examError.set('وقت القفل لازم يكون في المستقبل.');
      return;
    }

    this.examError.set('');
    this.creating.set(true);
    this.exams
      .create({
        title,
        description: this.description().trim(),
        passMark,
        opensAt: this.toIso(this.opensAt()),
        closesAt: this.toIso(this.closesAt()),
        courseId: this.courseId,
        timeLimit: this.timeLimit() === '' ? undefined : minutes,
        showResultImmediately: this.showResultImmediately(),
      })
      .subscribe({
        next: (exam) => {
          this.creating.set(false);
          this.toast.success('تم إنشاء الامتحان، ضيف أسئلته');
          this.router.navigate(['/teacher/courses', this.courseId, 'exams', exam.id]);
        },
        error: (err: HttpErrorResponse) => {
          this.creating.set(false);
          this.examError.set(examSaveError(err));
        },
      });
  }
}
