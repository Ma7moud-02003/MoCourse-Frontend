import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book, BookService } from '../core/book.service';
import { bookPriceText, isPricedBook, sizeText } from '../core/book-display';
import { errorMessage } from '../core/error-message';
import { AppFooter } from '../layout/app-footer/app-footer';
import { AppHeader } from '../layout/app-header/app-header';
import { PageHero } from '../shared/page-hero/page-hero';

// مكتبة الكتب: the books of the courses he is in, as covers he taps to read.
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
  readonly bookPriceText = bookPriceText;
  readonly isPricedBook = isPricedBook;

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
