import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { QuestionPicture } from './question-picture';

// The student's exam screen puts this above the question text; these check what it draws.
@Component({
  imports: [QuestionPicture],
  template: `<app-question-picture [url]="url()" />`,
})
class Host {
  url = signal<string | null | undefined>(null);
}

function render(url: string | null | undefined) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.url.set(url);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('QuestionPicture', () => {
  it('shows the picture of a question that has one', () => {
    const img = render('https://res.cloudinary.com/demo/image/upload/exam/images/a.png').querySelector('img');
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toBe('https://res.cloudinary.com/demo/image/upload/exam/images/a.png');
    expect(img!.getAttribute('alt')).toBe('صورة السؤال');
  });

  it('scales down: never wider than its box, never taller than 30% of the screen', () => {
    const img = render('https://res.cloudinary.com/demo/a.png').querySelector('img')!;
    expect(img.className).toContain('max-w-full');
    expect(img.className).toContain('max-h-[30dvh]');
    expect(img.className).toContain('h-auto');
  });

  it('draws nothing for a question without a picture', () => {
    expect(render(null).querySelector('img')).toBeNull();
    expect(render(undefined).querySelector('img')).toBeNull();
    expect(render('').querySelector('img')).toBeNull();
  });
});
