import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CourseService } from '../../core/course.service';
import { ExamService, examStatus, TeacherExam } from '../../core/exam.service';
import { examLimitText } from '../../core/exam-display';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';

// The exams of one course, as a plain list. Each exam opens its own page
// (settings, questions, publishing); a new exam has its own page too.
@Component({
  selector: 'app-course-exams',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './course-exams.html',
})
export class CourseExams implements OnInit {
  readonly limitText = examLimitText;
  readonly status = examStatus;
  private route = inject(ActivatedRoute);
  private exams = inject(ExamService);
  private courses = inject(CourseService);

  courseId = 0;
  courseTitle = signal('');
  list = signal<TeacherExam[]>([]);
  loading = signal(true);
  loadFailed = signal(false);

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.courses.details(this.courseId).subscribe({
      next: (course) => this.courseTitle.set(course.title),
      error: () => this.courseTitle.set(''),
    });
    this.exams.forCourse(this.courseId).subscribe({
      next: (exams) => {
        this.list.set(exams);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
      },
    });
  }

  // Shows an exam time in Arabic, in the user's local time.
  when(iso: string): string {
    return new Date(iso).toLocaleString('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
  }
}
