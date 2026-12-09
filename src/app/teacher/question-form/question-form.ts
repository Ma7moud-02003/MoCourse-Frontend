import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, filter, map, of } from 'rxjs';
import { ExamQuestion, ExamService, QuestionKind } from '../../core/exam.service';
import { UploadService } from '../../core/upload.service';
import { examSaveError } from '../../core/exam-display';
import { ToastService } from '../../core/toast.service';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { PageHero } from '../../shared/page-hero/page-hero';
import { PickedImage, QuestionImagePicker } from '../question-image-picker/question-image-picker';

// One page for one question: a new question, or the edit of an existing one
// (the address says which). When it is saved he goes back to the exam page.
@Component({
  selector: 'app-question-form',
  imports: [RouterLink, AppHeader, AppFooter, PageHero, QuestionImagePicker],
  templateUrl: './question-form.html',
})
export class QuestionForm implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private exams = inject(ExamService);
  private toast = inject(ToastService);
  private uploads = inject(UploadService);

  courseId = 0;
  examId = 0;
  questionId = 0; // 0 = a new question
  loading = signal(true);
  loadFailed = signal(false);
  existingCount = 0; // how many questions the exam has, so a new one goes last

  // a new question
  kind = signal<QuestionKind>('mcq');
  questionText = signal('');
  mark = signal('1');
  choiceTexts = signal<string[]>(['', '', '', '']);
  correct = signal(0); // the position of the right answer

  // editing: the choices keep their ids
  editing = signal<ExamQuestion | null>(null);
  editChoices = signal<{ id: number; text: string }[]>([]);
  editCorrect = signal(0); // the id of the right choice

  // the picture: a new file waits here until he saves; removed = take the current one off
  image = signal<PickedImage>({ file: null, removed: false });
  pickerKey = signal(0); // a new key makes the picker start empty again

  error = signal('');
  saving = signal(false);

  setImage(picked: PickedImage) {
    this.image.set(picked);
  }

  // Sends the chosen file straight to Cloudinary. Answers null when there is no new file.
  private uploadImage(): Observable<{ imageUrl: string; imagePublicId: string } | null> {
    const file = this.image().file;
    if (!file) return of(null);
    return this.uploads.signAndUpload('question', file).pipe(
      filter((r) => r.done),
      map((r) => ({ imageUrl: r.url ?? '', imagePublicId: r.publicId })),
    );
  }

  private imageError(err: unknown): string {
    if (err instanceof Error && err.message === 'too-big') return 'الصورة كبيرة أوي، أكبر حجم 5 ميجا.';
    return examSaveError(err as HttpErrorResponse);
  }

  ngOnInit() {
    this.courseId = Number(this.route.snapshot.paramMap.get('id'));
    this.examId = Number(this.route.snapshot.paramMap.get('examId'));
    this.questionId = Number(this.route.snapshot.paramMap.get('questionId') ?? 0);
    this.exams.questions(this.examId).subscribe({
      next: (list) => {
        this.existingCount = list.length;
        if (this.questionId) {
          const question = list.find((item) => item.id === this.questionId);
          if (!question) {
            this.loadFailed.set(true);
          } else {
            this.editing.set(question);
            this.questionText.set(question.question);
            this.mark.set(String(question.mark));
            this.editChoices.set(question.choices.map((c) => ({ id: c.id, text: c.text })));
            this.editCorrect.set(question.choices.find((c) => c.isCorrect)?.id ?? 0);
          }
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
      },
    });
  }

  private backToExam() {
    this.router.navigate(['/teacher/courses', this.courseId, 'exams', this.examId]);
  }

  chooseKind(kind: QuestionKind) {
    this.kind.set(kind);
    this.correct.set(0);
    this.error.set('');
  }

  setChoice(index: number, text: string) {
    this.choiceTexts.update((list) => list.map((old, i) => (i === index ? text : old)));
  }

  setEditChoice(id: number, text: string) {
    this.editChoices.update((list) => list.map((c) => (c.id === id ? { ...c, text } : c)));
  }

  // "again" = after saving, stay here with an empty form for the next question
  save(again = false) {
    if (this.questionId) this.saveEdit();
    else this.saveNew(again);
  }

  private saveNew(again: boolean) {
    const text = this.questionText().trim();
    const mark = Number(this.mark());
    if (!text) {
      this.error.set('اكتب نص السؤال.');
      return;
    }
    if (!Number.isInteger(mark) || mark < 1) {
      this.error.set('درجة السؤال لازم تكون رقم صحيح من 1 فوق.');
      return;
    }

    // a true/false question always has the same two answers
    const texts = this.kind() === 'true_false' ? ['صح', 'غلط'] : this.choiceTexts();
    // for a multiple choice question we ignore the empty boxes
    const filled = texts
      .map((choice, index) => ({ text: choice.trim(), index }))
      .filter((choice) => choice.text !== '');
    if (this.kind() === 'mcq' && filled.length < 2) {
      this.error.set('اكتب اختيارين على الأقل.');
      return;
    }
    if (!filled.some((choice) => choice.index === this.correct())) {
      this.error.set('اختار الإجابة الصح من الاختيارات المكتوبة.');
      return;
    }

    this.error.set('');
    this.saving.set(true);
    this.uploadImage().subscribe({
      next: (uploaded) => this.sendNew(text, mark, filled, again, uploaded),
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.imageError(err));
      },
    });
  }

  private sendNew(
    text: string,
    mark: number,
    filled: { text: string; index: number }[],
    again: boolean,
    uploaded: { imageUrl: string; imagePublicId: string } | null,
  ) {
    this.exams
      .addQuestion(this.examId, {
        question: text,
        type: this.kind(),
        mark,
        order: this.existingCount + 1,
        ...(uploaded ?? {}),
        choices: filled.map((choice, position) => ({
          text: choice.text,
          isCorrect: choice.index === this.correct(),
          order: position + 1,
        })),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('تم إضافة السؤال');
          if (again) {
            this.existingCount++;
            this.questionText.set('');
            this.mark.set('1');
            this.choiceTexts.set(['', '', '', '']);
            this.correct.set(0);
            this.kind.set('mcq');
            this.image.set({ file: null, removed: false });
            this.pickerKey.update((k) => k + 1);
          } else {
            this.backToExam();
          }
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(examSaveError(err));
        },
      });
  }

  private saveEdit() {
    const text = this.questionText().trim();
    const mark = Number(this.mark());
    if (!text) {
      this.error.set('اكتب نص السؤال.');
      return;
    }
    if (!Number.isInteger(mark) || mark < 1) {
      this.error.set('درجة السؤال لازم تكون رقم صحيح من 1 فوق.');
      return;
    }
    if (this.editChoices().some((c) => c.text.trim() === '')) {
      this.error.set('كل اختيار لازم يكون مكتوب.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.uploadImage().subscribe({
      next: (uploaded) => this.sendEdit(text, mark, uploaded),
      error: (err: unknown) => {
        this.saving.set(false);
        this.error.set(this.imageError(err));
      },
    });
  }

  private sendEdit(text: string, mark: number, uploaded: { imageUrl: string; imagePublicId: string } | null) {
    // new file = replace, "remove" = take it off, nothing = leave the picture as it is
    const picture = uploaded ?? (this.image().removed ? { imageUrl: null, imagePublicId: null } : {});
    this.exams
      .updateQuestion(this.questionId, {
        question: text,
        mark,
        ...picture,
        choices: this.editChoices().map((c) => ({
          id: c.id,
          text: c.text.trim(),
          isCorrect: c.id === this.editCorrect(),
        })),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.toast.success('تم حفظ السؤال');
          this.backToExam();
        },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          this.error.set(examSaveError(err));
        },
      });
  }
}
