import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CourseStudent, TeacherCourse, TeacherService } from '../../core/teacher.service';
import { PageHero } from '../../shared/page-hero/page-hero';
import { MiniArt } from '../../shared/mini-art/mini-art';
import { AppFooter } from '../../layout/app-footer/app-footer';
import { AppHeader } from '../../layout/app-header/app-header';
import { UserService } from '../../core/user.service';
import { GuardianMessage } from '../guardian-message/guardian-message';

// The teacher picks one of his courses and sees its students with how far each one got.
@Component({
  selector: 'app-all-students',
  imports: [MiniArt, PageHero, RouterLink, AppHeader, AppFooter, GuardianMessage],
  templateUrl: './all-students.html',
})
export class AllStudents implements OnInit {
  private teacher = inject(TeacherService);
  private route = inject(ActivatedRoute);
  private users = inject(UserService);

  courses = signal<TeacherCourse[]>([]);
  courseId = signal(0);
  // how many students each of his courses has, so the chips say where the students are
  counts = signal<Record<number, number>>({});
  students = signal<CourseStudent[]>([]);
  // the percent of each student, by student id; missing until it arrives
  progress = signal<Record<number, number>>({});
  search = signal('');
  // his own name, so the ready message to a guardian says who is writing
  teacherName = signal('');
  loading = signal(true);
  failed = signal(false);

  // the students whose name contains the search text
  shown = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.students().filter((s) => s.user.fullName.toLowerCase().includes(text));
  });

  // the three number tiles
  learning = computed(() => this.students().filter((s) => s.status !== 'completed').length);
  finished = computed(() => this.students().filter((s) => s.status === 'completed').length);

  // the course whose students are on screen, by name, so there is no doubt which one it is
  selectedTitle = computed(
    () => this.courses().find((course) => course.id === this.courseId())?.title ?? '',
  );

  // A WhatsApp link to the guardian's number, or nothing when he never saved one.
  waLink(raw: string | null | undefined): string | null {
    const digits = String(raw ?? '').replace(/[^\d]/g, '');
    return digits.length >= 8 ? `https://wa.me/${digits}` : null;
  }

  ngOnInit() {
    // ?course=16 opens straight on that course (the course page and the codes page link here),
    // so a teacher who just saw one student on his course lands on that same course
    const wanted = Number(this.route.snapshot.queryParamMap.get('course')) || 0;
    this.users.me().subscribe({
      next: (me) => this.teacherName.set(me.personalInfo?.fullName ?? ''),
      error: () => this.teacherName.set(''),
    });
    this.teacher.myCourses().subscribe({
      next: (list) => {
        // newest first: the course he just made is the one he is looking for
        const ordered = [...list].sort(
          (a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime(),
        );
        this.courses.set(ordered);
        if (!ordered.length) {
          this.loading.set(false);
          return;
        }
        const start = ordered.find((course) => course.id === wanted) ?? ordered[0];
        this.pick(start.id);
        for (const course of ordered) this.loadCount(course.id);
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  private loadCount(courseId: number) {
    this.teacher.studentsCount(courseId).subscribe({
      next: (count) =>
        this.counts.update((all) => ({ ...all, [courseId]: Number(count) || 0 })),
    });
  }

  pick(id: number) {
    this.courseId.set(id);
    this.students.set([]);
    this.progress.set({});
    this.loading.set(true);
    this.teacher.students(id).subscribe({
      next: (list) => {
        this.students.set(list);
        this.loading.set(false);
        this.counts.update((all) => ({ ...all, [id]: list.length }));
        // one small request per student for his percent
        for (const s of list) {
          this.teacher.studentProgress(id, s.user.id).subscribe({
            next: (p) =>
              this.progress.update((all) => ({ ...all, [s.user.id]: Math.round(p.persentage) })),
          });
        }
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }
}
