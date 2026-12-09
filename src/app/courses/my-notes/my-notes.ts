import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/error-message';
import { LessonNotesService, MyNote, clock } from '../../core/lesson-notes.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';

// One lesson with the notes the student wrote on it.
interface LessonGroup {
  lessonId: number;
  lessonTitle: string;
  courseId: number;
  courseTitle: string;
  notes: MyNote[];
}

// "ملاحظاتي": every note he wrote, by lesson, each one a way back to that lesson.
@Component({
  selector: 'app-my-notes',
  imports: [AppHeader, AppFooter, PageHero, RouterLink],
  templateUrl: './my-notes.html',
})
export class MyNotes implements OnInit {
  private service = inject(LessonNotesService);

  notes = signal<MyNote[]>([]);
  loading = signal(true);
  error = signal('');
  courseFilter = signal(0); // 0 = every course
  readonly clock = clock;

  courses = computed(() => {
    const seen = new Map<number, string>();
    for (const n of this.notes()) seen.set(n.courseId, n.courseTitle);
    return [...seen].map(([id, title]) => ({ id, title }));
  });

  groups = computed<LessonGroup[]>(() => {
    const filter = this.courseFilter();
    const out: LessonGroup[] = [];
    for (const n of this.notes()) {
      if (filter && n.courseId !== filter) continue;
      let g = out.find((x) => x.lessonId === n.lessonId);
      if (!g) {
        g = { lessonId: n.lessonId, lessonTitle: n.lessonTitle, courseId: n.courseId, courseTitle: n.courseTitle, notes: [] };
        out.push(g);
      }
      g.notes.push(n);
    }
    for (const g of out) g.notes.sort((a, b) => (a.second ?? 1e9) - (b.second ?? 1e9) || a.id - b.id);
    return out;
  });

  ngOnInit() {
    this.service.mine().subscribe({
      next: (list) => {
        this.notes.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  remove(note: MyNote) {
    this.service.remove(note.id).subscribe({
      next: () => this.notes.update((all) => all.filter((n) => n.id !== note.id)),
      error: (err) => this.error.set(errorMessage(err)),
    });
  }
}
