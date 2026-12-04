import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AssistantService, AssistantStudent, StudentReview } from '../core/assistant.service';
import { errorMessage } from '../core/error-message';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { PageHero } from '../shared/page-hero/page-hero';

// The students of the teacher. Pick one to review his account: the courses he joined
// and the transfers he sent.
@Component({
  selector: 'app-assistant-students',
  imports: [AppHeader, AppFooter, PageHero],
  templateUrl: './assistant-students.html',
})
export class AssistantStudents implements OnInit {
  private service = inject(AssistantService);

  students = signal<AssistantStudent[]>([]);
  loading = signal(true);
  search = signal('');
  note = signal('');

  selected = signal<StudentReview | null>(null);
  opening = signal(false);

  shown = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.students();
    return this.students().filter(
      (s) => s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q),
    );
  });

  ngOnInit() {
    this.service.students().subscribe({
      next: (list) => {
        this.students.set(list);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.note.set(err.status === 403 ? 'الصفحة دي للمساعدين بس.' : errorMessage(err));
      },
    });
  }

  open(student: AssistantStudent) {
    this.opening.set(true);
    this.note.set('');
    this.service.student(student.id).subscribe({
      next: (review) => {
        this.selected.set(review);
        this.opening.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.opening.set(false);
        this.note.set(errorMessage(err));
      },
    });
  }

  back() {
    this.selected.set(null);
  }

  statusText(status: string): string {
    if (status === 'PAID') return 'مقبول';
    if (status === 'FAILED') return 'مرفوض';
    if (status === 'WAITING_APPROVAL') return 'مستني مراجعة';
    return 'لسه مادفعش';
  }

  enrollText(status: string): string {
    return status === 'completed' ? 'أكمل الكورس' : 'بيتعلّم';
  }

  dateText(iso: string | null): string {
    return iso ? new Date(iso).toLocaleDateString('ar-EG-u-nu-latn') : '';
  }
}
