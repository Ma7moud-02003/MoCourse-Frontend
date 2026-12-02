import { Directive, ElementRef, OnChanges, OnDestroy, inject, input, output, signal } from '@angular/core';

export interface VideoLevel {
  index: number;
  height: number;
}

// Plays a lesson video. A Bunny Stream link (.m3u8) plays through hls.js (or natively on Safari);
// any other link (older Cloudinary videos) is set as a plain src, so both kinds work on one page.
@Directive({ selector: 'video[appHlsSrc]', exportAs: 'hlsVideo' })
export class HlsVideo implements OnChanges, OnDestroy {
  appHlsSrc = input<string | null | undefined>(null);
  // Fires when the video cannot be played. For a fresh Bunny upload that is usually "still processing".
  playbackFailed = output<void>();
  private el = inject<ElementRef<HTMLVideoElement>>(ElementRef);
  // The sizes Bunny made for this video (240p ... 720p). Empty when the browser plays the link itself.
  levels = signal<VideoLevel[]>([]);
  // -1 means automatic (the player picks by connection speed); otherwise the chosen level index.
  chosen = signal(-1);
  // The height the player is showing right now, so "auto" can say what it picked.
  playingHeight = signal(0);
  private hls: HlsLike | null = null;
  private run = 0;

  ngOnChanges() {
    const video = this.el.nativeElement;
    const url = this.appHlsSrc();
    const mine = ++this.run;
    this.stop();
    this.levels.set([]);
    this.chosen.set(-1);
    this.playingHeight.set(0);
    if (!url) {
      video.removeAttribute('src');
      return;
    }
    video.onerror = () => this.playbackFailed.emit();
    if (!url.includes('.m3u8')) {
      video.src = url;
      return;
    }
    // hls.js comes first wherever the browser can run it, even where the browser can play .m3u8
    // itself (new Chrome can): only hls.js gives the quality list and a good starting size.
    // Browsers without it (older iPhones) play the link natively.
    import('hls.js').then(({ default: Hls }) => {
      if (mine !== this.run) return;
      if (!Hls.isSupported()) {
        video.src = url;
        return;
      }
      // hls.js assumes a slow 0.5 Mbit/s line until it has measured one, so it used to start on
      // 240p and climb slowly. Assuming a normal home line starts on the good picture instead.
      const hls = new Hls({ abrEwmaDefaultEstimate: 5_000_000, capLevelToPlayerSize: false });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) this.playbackFailed.emit();
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        this.levels.set(
          hls.levels
            .map((l, index) => ({ index, height: l.height }))
            .filter((l) => l.height > 0)
            .sort((a, b) => b.height - a.height),
        );
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        this.playingHeight.set(hls.levels[data.level]?.height ?? 0);
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      this.hls = hls;
    });
  }

  /** -1 = automatic, otherwise a level index from levels(). */
  setLevel(index: number) {
    if (!this.hls) return;
    this.hls.currentLevel = index;
    this.chosen.set(index);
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

// the few parts of hls.js used here (the library is loaded lazily, so it has no static type)
interface HlsLike {
  destroy(): void;
  currentLevel: number;
}
