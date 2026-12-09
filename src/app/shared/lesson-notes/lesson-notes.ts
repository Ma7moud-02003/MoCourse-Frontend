import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, input, output, signal, untracked } from '@angular/core';
import { errorMessage } from '../../core/error-message';
import { LessonNote, LessonNotesService, clock } from '../../core/lesson-notes.service';
import { inject } from '@angular/core';

// The student's own notes on one lesson, under the lesson. A note on a video can remember the second
// he was at, and tapping that second takes him back to it. Only he can read his notes.
@Component({
  selector: 'app-lesson-notes',
  templateUrl: './lesson-notes.html',
})
export class LessonNotes {
  private service = inject(LessonNotesService);

  lessonId = input.required<number>();
  isVideo = input(false);
  // the second the video is at right now (null when there is no video to ask)
  currentSecond = input<() => number | null>(() => null);
  seek = output<number>();

  readonly clock = clock;
  open = signal(false);
  notes = signal<LessonNote[]>([]);
  loaded = signal(false);
  locked = signal(false); // not subscribed: no notes
  error = signal('');
  text = signal('');
  withSecond = signal(true);
  saving = signal(false);
  editingId = signal(0);
  editText = signal('');

  constructor() {
    // a new lesson: forget the old notes and read this lesson's
    effect(() => {
      const id = this.lessonId();
      untracked(() => this.load(id));
    });
  }

  private load(id: number) {
    this.notes.set([]);
    this.loaded.set(false);
    this.locked.set(false);
    this.error.set('');
    this.text.set('');
    this.editingId.set(0);
    this.service.forLesson(id).subscribe({
      next: (list) => {
        if (id !== this.lessonId()) return;
        this.notes.set(list);
        this.loaded.set(true);
      },
      error: (err: HttpErrorResponse) => {
        if (id !== this.lessonId()) return;
        this.loaded.set(true);
        if (err.status === 403 || err.status === 401) this.locked.set(true);
        else this.error.set(errorMessage(err));
      },
    });
  }

  // the second shown on the "add" button, read when the form is open
  nowSecond(): number | null {
    return this.isVideo() ? this.currentSecond()() : null;
  }

  add() {
    const body = this.text().trim();
    if (!body || this.saving()) return;
    const second = this.withSecond() ? this.nowSecond() : null;
    this.saving.set(true);
    this.error.set('');
    this.service.add(this.lessonId(), body, second === null ? undefined : second).subscribe({
      next: (note) => {
        this.saving.set(false);
        this.text.set('');
        this.notes.update((all) => this.sorted([...all, note]));
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }

  startEdit(note: LessonNote) {
    this.editingId.set(note.id);
    this.editText.set(note.body);
  }

  saveEdit(note: LessonNote) {
    const body = this.editText().trim();
    if (!body) return;
    this.service.edit(note.id, body).subscribe({
      next: (saved) => {
        this.notes.update((all) => all.map((n) => (n.id === saved.id ? saved : n)));
        this.editingId.set(0);
      },
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err)),
    });
  }

  remove(note: LessonNote) {
    this.service.remove(note.id).subscribe({
      next: () => this.notes.update((all) => all.filter((n) => n.id !== note.id)),
      error: (err: HttpErrorResponse) => this.error.set(errorMessage(err)),
    });
  }

  // the same order the server gives: notes on the video by second, then the others as written
  private sorted(list: LessonNote[]): LessonNote[] {
    const timed = list.filter((n) => n.second !== null).sort((a, b) => (a.second ?? 0) - (b.second ?? 0));
    return [...timed, ...list.filter((n) => n.second === null)];
  }

  onInput(event: Event) {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }

  onEditInput(event: Event) {
    this.editText.set((event.target as HTMLTextAreaElement).value);
  }
}
