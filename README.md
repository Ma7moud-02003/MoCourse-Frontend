# MoCourse frontend

The web app for MoCourse, an Arabic e-learning platform, built with **Angular 22**, **TypeScript** and **Tailwind 4**. The whole interface is right to left, in Egyptian Arabic.

[![CI](https://github.com/Ma7moud-02003/MoCourse-Frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/Ma7moud-02003/MoCourse-Frontend/actions/workflows/ci.yml)

Live: https://mocourse-frontend.vercel.app

## What is in it

77 routes across four areas, one per role:

- **Student:** courses, dashboard, my courses, lessons (video, file, text), homework, quizzes, certificates and the printable certificate page, badges, notes, my reviews, books library, messages, notifications
- **Teacher:** public page settings, course form, course content (sections and lessons), students, subscription codes, exams and the question builder, homework and corrections, books, community questions, transfer requests, commission, assistants, reports, payout details, dashboard, feedback
- **Assistant:** the teacher's students and the transfers waiting for an answer
- **Admin:** users, teachers, courses, categories, reviews, transfers, commission, assistants, feedback, announcements, action log
- **Public, no login:** teacher page (`/t/:slug`), about, contact, help, privacy, terms, data deletion, certificate verification

## How it is organized

```
src/app/
  core/        64 files: one service per area (course, lesson, enrollment, exam,
               certificate, book, purchase, commission, notification, ...),
               auth guard and interceptor, config.ts with the API address,
               small pure helpers that have their own spec files
  auth/        login, register, forgot and reset password, verify email, shared shell
  courses/     the student side: list, dashboard, lesson page, homework, quiz, certificates
  teacher/     everything a teacher does, one folder per page
  assistant/   assistant home and the student list
  admin/       admin pages
  books/ feedback/ messages/ notifications/ my-reviews/ profile/ public/ legal/
  layout/      the shell, side menu, mobile tabs
  shared/      components used in more than one place
```

Styling is Tailwind 4 plus the shared styles in `src/styles.css`. Nothing is hard-coded to a backend host: the address lives in `src/app/core/config.ts`.

## Running it

```bash
npm install
npm start          # http://localhost:4200
```

The API address is `API_URL` in `src/app/core/config.ts`. It points at the deployed API by default; change it to `http://localhost:3000/api` to run against a local backend.

## Tests

Vitest, 16 spec files covering the pure helpers and services in `core` (auth role, avatar, book and course display, error messages, exam and homework display, progress, return url, and more).

```bash
npm test -- --watch=false
```

As of December 2026: 104 tests, all passing, and a clean `npm run build`. Every PR runs both in GitHub Actions.

## Build and deploy

```bash
npm run build      # output in dist/mocourse
```

Deployed on Vercel, with Cloudflare Pages also wired up for branch previews.
