import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { HlsVideo } from '../../core/hls-video';

/**
 * The lesson video with MoCourse's own controls: play, skip 10 s, a seek bar, speed,
 * quality (the sizes Bunny made), volume and full screen. Anything placed inside the tag
 * (the student's watermark) floats over the picture, also in full screen.
 */
@Component({
  selector: 'app-video-player',
  imports: [HlsVideo],
  styleUrl: './video-player.css',
  templateUrl: './video-player.html',
  host: { '(document:fullscreenchange)': 'onFullscreenChange()' },
})
export class VideoPlayer {
  src = input.required<string>();
  /** The lesson length from the API. Shown until the video reports its own duration,
   *  so the control bar never reads 0:00 while the stream is still loading. */
  knownSeconds = input<number>(0);
  failed = output<void>();
  ready = output<HTMLVideoElement>();
  tick = output<HTMLVideoElement>();
  paused = output<HTMLVideoElement>();

  private box = viewChild.required<ElementRef<HTMLElement>>('box');
  private hls = viewChild.required(HlsVideo);
  private videoRef = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  playing = signal(false);
  current = signal(0);
  duration = signal(0);
  buffered = signal(0);
  muted = signal(false);
  speed = signal(1);
  fullscreen = signal(false);
  menu = signal<'' | 'speed' | 'quality'>('');
  // the bar hides while playing; moving the mouse or tapping brings it back
  barVisible = signal(true);
  private hideTimer: ReturnType<typeof setTimeout> | undefined;

  speeds = [0.75, 1, 1.25, 1.5, 2];
  levels = computed(() => this.hls().levels());
  qualityLabel = computed(() => {
    const h = this.hls();
    if (h.chosen() === -1) {
      const now = h.playingHeight();
      return now ? `تلقائي · ${now}p` : 'تلقائي';
    }
    return `${h.levels().find((l) => l.index === h.chosen())?.height ?? ''}p`;
  });
  qualityShort = computed(() => (this.hls().chosen() === -1 ? 'تلقائي' : this.qualityLabel()));
  /** What the bar measures against: the video's own duration once it is known, else the lesson length from the API. */
  total = computed(() => this.duration() || this.knownSeconds() || 0);
  progress = computed(() => (this.total() ? (this.current() / this.total()) * 100 : 0));
  bufferedPct = computed(() => (this.total() ? (this.buffered() / this.total()) * 100 : 0));

  private get video() {
    return this.videoRef().nativeElement;
  }

  toggle() {
    const v = this.video;
    if (v.paused) void v.play();
    else v.pause();
    this.menu.set('');
  }

  skip(seconds: number) {
    const v = this.video;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + seconds));
  }

  seek(value: string) {
    this.video.currentTime = (Number(value) / 1000) * this.total();
  }

  toggleMute() {
    const v = this.video;
    v.muted = !v.muted;
    this.muted.set(v.muted);
  }

  setSpeed(rate: number) {
    this.video.playbackRate = rate;
    this.speed.set(rate);
    this.menu.set('');
  }

  setQuality(index: number) {
    this.hls().setLevel(index);
    this.menu.set('');
  }

  openMenu(which: 'speed' | 'quality') {
    this.menu.set(this.menu() === which ? '' : which);
  }

  async toggleFullscreen() {
    const el = this.box().nativeElement;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else {
      // iPhone Safari can only show the bare video in full screen
      (this.video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.();
    }
  }

  onFullscreenChange() {
    this.fullscreen.set(document.fullscreenElement === this.box().nativeElement);
  }

  onMetadata() {
    this.duration.set(this.video.duration || 0);
    this.ready.emit(this.video);
  }

  onTime() {
    const v = this.video;
    this.current.set(v.currentTime);
    this.duration.set(v.duration || 0);
    if (v.buffered.length) this.buffered.set(v.buffered.end(v.buffered.length - 1));
    this.tick.emit(v);
  }

  onPlay() {
    this.playing.set(true);
    this.showBar();
  }

  onPause() {
    this.playing.set(false);
    this.barVisible.set(true);
    this.paused.emit(this.video);
  }

  showBar() {
    this.barVisible.set(true);
    clearTimeout(this.hideTimer);
    if (this.playing()) {
      this.hideTimer = setTimeout(() => {
        if (this.playing() && !this.menu()) this.barVisible.set(false);
      }, 3000);
    }
  }

  onKey(event: KeyboardEvent) {
    if ((event.target as HTMLElement).tagName === 'INPUT') return;
    const keys: Record<string, () => void> = {
      ' ': () => this.toggle(),
      k: () => this.toggle(),
      ArrowRight: () => this.skip(10),
      ArrowLeft: () => this.skip(-10),
      m: () => this.toggleMute(),
      f: () => void this.toggleFullscreen(),
    };
    const run = keys[event.key];
    if (run) {
      event.preventDefault();
      run();
      this.showBar();
    }
  }

  time(seconds: number) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    const two = (n: number) => String(n).padStart(2, '0');
    return h ? `${h}:${two(m % 60)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
  }
}
