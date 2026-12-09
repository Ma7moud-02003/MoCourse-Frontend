import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book, BookService } from '../core/book.service';
import { sizeText } from '../core/book-display';
import { errorMessage } from '../core/error-message';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { PageHero } from '../shared/page-hero/page-hero';

// مكتبة الكتب: every book the teachers added, as covers the student taps to read.
@Component({
  selector: 'app-library',
  imports: [RouterLink, AppHeader, AppFooter, PageHero],
  templateUrl: './library.html',
})
export class Library implements OnInit {
  private books = inject(BookService);

  list = signal<Book[]>([]);
  loading = signal(true);
  failed = signal('');
  readonly sizeText = sizeText;

  ngOnInit() {
    this.books.list().subscribe({
      next: (list) => {
        this.list.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.failed.set(errorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
