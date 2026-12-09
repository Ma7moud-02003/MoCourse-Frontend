import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { PickedImage, QuestionImagePicker } from './question-image-picker';

function setup(existingUrl: string | null = null) {
  const fixture = TestBed.createComponent(QuestionImagePicker);
  fixture.componentRef.setInput('existingUrl', existingUrl);
  const events: PickedImage[] = [];
  fixture.componentInstance.changed.subscribe((e) => events.push(e));
  fixture.detectChanges();
  return { fixture, events, el: fixture.nativeElement as HTMLElement };
}

function pickFile(fixture: ReturnType<typeof setup>['fixture'], file: File) {
  const input = fixture.nativeElement.querySelector('input[type=file]') as HTMLInputElement;
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

describe('QuestionImagePicker', () => {
  it('asks to pick a picture when there is none', () => {
    const { el } = setup();
    expect(el.textContent).toContain('اختار صورة');
    expect(el.querySelector('img')).toBeNull();
  });

  it('shows a thumbnail of the question\'s current picture, with a remove button', () => {
    const { el } = setup('https://res.cloudinary.com/demo/a.png');
    expect(el.querySelector('img')).not.toBeNull();
    expect(el.textContent).toContain('شيل الصورة');
  });

  it('hands the chosen file to the form and shows it', () => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
    const { fixture, events, el } = setup();
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    pickFile(fixture, file);
    expect(events.at(-1)).toEqual({ file, removed: false });
    expect(el.querySelector('img')!.getAttribute('src')).toBe('blob:preview');
  });

  it('refuses a file that is not an image', () => {
    const { fixture, events, el } = setup();
    pickFile(fixture, new File(['x'], 'a.pdf', { type: 'application/pdf' }));
    expect(events).toHaveLength(0);
    expect(el.querySelector('[role=alert]')).not.toBeNull();
  });

  it('removes the current picture', () => {
    const { fixture, events, el } = setup('https://res.cloudinary.com/demo/a.png');
    const button = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('شيل'))!;
    button.click();
    fixture.detectChanges();
    expect(events.at(-1)).toEqual({ file: null, removed: true });
    expect(el.querySelector('img')).toBeNull();
  });
});
