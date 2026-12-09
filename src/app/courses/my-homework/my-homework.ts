import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HomeworkService, MyHomeworkRow } from '../../core/homework.service';
import { dueText, rowStateLabel, rowStateTone } from '../../core/homework-display';
import { errorMessage } from '../../core/error-message';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';

// "واجباتي": every homework of every course the student is in, newest first, with where he stands on
// each one. A row opens the homework on its lesson.
@Component({
  selector: 'app-my-homework',
  imports: [MiniArt, PageHero, AppHeader, AppFooter, RouterLink],
  templateUrl: './my-homework.html',
})
export class MyHomeworkPage implements OnInit {
  private homeworkApi = inject(HomeworkService);

  rows = signal<MyHomeworkRow[]>([]);
  loading = signal(true);
  error = signal('');

  // the filter on top: everything, what still waits for him, or what the teacher corrected
  tab = signal<'all' | 'todo' | 'corrected'>('all');
  tabs = [
    { id: 'all', label: 'الكل' },
    { id: 'todo', label: 'مستني منّي' },
    { id: 'corrected', label: 'اتصحح' },
  ] as const;

  shown = computed(() =>
    this.rows().filter(
      (row) =>
        this.tab() === 'all' ||
        (this.tab() === 'corrected' ? row.state === 'reviewed' : row.state !== 'reviewed'),
    ),
  );
  // how many still need him: not handed in, or handed in and not corrected yet
  waiting = computed(() => this.rows().filter((row) => row.state !== 'reviewed').length);
  corrected = computed(() => this.rows().filter((row) => row.state === 'reviewed').length);

  // what the template reads: the same three helpers as the homework page itself
  readonly stateLabel = rowStateLabel;
  readonly stateTone = rowStateTone;
  readonly dueText = dueText;

  ngOnInit() {
    this.homeworkApi.allMine().subscribe({
      next: (res) => {
        this.rows.set(res.homework);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
