import { Directive, ElementRef, OnChanges, OnDestroy, inject, input } from '@angular/core';

// Plays a lesson video. A Bunny Stream link (.m3u8) plays through hls.js (or natively on Safari);
// any other link (older Cloudinary videos) is set as a plain src, so both kinds work on one page.
@Directive({ selector: 'video[appHlsSrc]' })
export class HlsVideo implements OnChanges, OnDestroy {
  appHlsSrc = input<string | null | undefined>(null);
  private el = inject<ElementRef<HTMLVideoElement>>(ElementRef);
  private hls: { destroy(): void } | null = null;
  private run = 0;

  ngOnChanges() {
    const video = this.el.nativeElement;
    const url = this.appHlsSrc();
    const mine = ++this.run;
    this.stop();
    if (!url) {
      video.removeAttribute('src');
      return;
    }
    if (!url.includes('.m3u8') || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      return;
    }
    import('hls.js').then(({ default: Hls }) => {
      if (mine !== this.run) return;
      if (!Hls.isSupported()) {
        video.src = url;
        return;
      }
      const hls = new Hls();
      hls.loadSource(url);
      hls.attachMedia(video);
      this.hls = hls;
    });
  }

  ngOnDestroy() {
    this.run++;
    this.stop();
  }

  private stop() {
    this.hls?.destroy();
    this.hls = null;
  }
}
