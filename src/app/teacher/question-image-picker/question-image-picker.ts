import { Component, OnDestroy, input, output, signal } from '@angular/core';
import { QuestionPicture } from '../../shared/question-picture/question-picture';

// What the picker tells the form: a new file to upload when he saves, or that the picture is gone.
export interface PickedImage {
  file: File | null;
  removed: boolean;
}

// A small control on the question form: pick a picture, see it, take it off. The file is only
// uploaded when the question is saved, so a picture he changes his mind about leaves nothing behind.
@Component({
  selector: 'app-question-image-picker',
  imports: [QuestionPicture],
  templateUrl: './question-image-picker.html',
})
export class QuestionImagePicker implements OnDestroy {
  // the picture the question already has (when editing)
  existingUrl = input<string | null | undefined>(null);
  changed = output<PickedImage>();

  preview = signal<string | null>(null);
  existingGone = signal(false);
  error = signal('');

  shown(): string | null {
    if (this.preview()) return this.preview();
    return this.existingGone() ? null : (this.existingUrl() ?? null);
  }

  pick(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.error.set('اختار صورة (png أو jpg أو webp).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.error.set('الصورة كبيرة أوي، أكبر حجم 5 ميجا.');
      return;
    }
    this.error.set('');
    this.revoke();
    this.preview.set(URL.createObjectURL(file));
    this.changed.emit({ file, removed: false });
  }

  remove() {
    this.error.set('');
    this.revoke();
    this.preview.set(null);
    this.existingGone.set(true);
    this.changed.emit({ file: null, removed: true });
  }

  private revoke() {
    const current = this.preview();
    if (current) URL.revokeObjectURL(current);
  }

  ngOnDestroy() {
    this.revoke();
  }
}
