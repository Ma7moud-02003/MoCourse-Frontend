import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { errorMessage } from '../../core/error-message';
import { CourseReport, ReportPeriod, ReportsService, TeacherReport } from '../../core/reports.service';

// The teacher's reports: every course's students, money and completion in one page,
// separate from الإحصائيات (the dashboard's quick look).
@Component({
  selector: 'app-teacher-reports',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, MiniArt, DecimalPipe],
  templateUrl: './reports.html',
})
export class TeacherReports implements OnInit {
  private reports = inject(ReportsService);

  readonly periods: { key: ReportPeriod; label: string }[] = [
    { key: 'month', label: 'الشهر ده' },
    { key: 'quarter', label: 'آخر ٣ شهور' },
    { key: 'year', label: 'السنة' },
    { key: 'all', label: 'كل الوقت' },
  ];

  period = signal<ReportPeriod>('month');
  report = signal<TeacherReport | null>(null);
  loading = signal(true);
  failed = signal('');

  // the chosen period in words, so the money card says what it covers
  periodLabel = computed(
    () => this.periods.find((p) => p.key === this.period())?.label ?? 'الشهر ده',
  );

  // busiest course first: the teacher reads the top of the list, and that is the one with students
  courses = computed<CourseReport[]>(() =>
    [...(this.report()?.courses ?? [])].sort((a, b) => b.students - a.students || b.revenueTotal - a.revenueTotal),
  );

  // a course nobody joined yet has nothing to report, so it is listed apart
  withStudents = computed(() => this.courses().filter((c) => c.students > 0));
  empty = computed(() => this.courses().filter((c) => c.students === 0));

  ngOnInit() {
    this.load();
  }

  choose(period: ReportPeriod) {
    if (period === this.period()) return;
    this.period.set(period);
    this.load();
  }

  private load() {
    this.loading.set(true);
    this.failed.set('');
    this.reports.teacher(this.period()).subscribe({
      next: (report) => {
        this.report.set(report);
        this.loading.set(false);
      },
      error: (err) => {
        this.failed.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
