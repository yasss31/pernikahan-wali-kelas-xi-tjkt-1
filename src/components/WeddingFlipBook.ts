import gsap from 'gsap';
import type { SoundEngine } from '../audio/SoundEngine';
import { STUDENT_LETTERS, type StudentLetter } from '../data/content';

/**
 * Physical 3D Tactile Scrapbook FlipBook (upgraded from user's FlipBook.ts + TikTok editorial scrapbook).
 * Drag/swipe pages or click controls to flip through verbatim messages from Fendy, Dias, Bayu, and Apri.
 */
export class WeddingFlipBook {
  private readonly stageEl: HTMLElement;
  private readonly indicatorEl: HTMLElement;
  private readonly sound: SoundEngine;
  private readonly onFinishReading?: () => void;
  private readonly onInspectPhoto?: (src: string, caption: string) => void;

  private leaves: HTMLElement[] = [];
  private currentLeaf = 0; // 0 = Cover closed, 1..4 = Student letters
  private totalLeaves = 0;
  private isAnimating = false;

  // Interactive pointer drag
  private isDragging = false;
  private dragDirection: 'next' | 'prev' | null = null;
  private activeDragLeafIdx = -1;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragProgress = 0;
  private dragLockedAxis: 'x' | 'y' | null = null;

  constructor(
    stageEl: HTMLElement,
    indicatorEl: HTMLElement,
    sound: SoundEngine,
    onFinishReading?: () => void,
    onInspectPhoto?: (src: string, caption: string) => void,
  ) {
    this.stageEl = stageEl;
    this.indicatorEl = indicatorEl;
    this.sound = sound;
    this.onFinishReading = onFinishReading;
    this.onInspectPhoto = onInspectPhoto;

    this.buildDOM();
    this.bindInteractions();
    this.syncZIndices();
    this.updateIndicator();
  }

  private renderBody(text: string): string {
    return text
      .split('\n\n')
      .map((p) => `<p>${p.trim()}</p>`)
      .join('');
  }

  private buildLetterLeaf(letter: StudentLetter, idx: number): HTMLElement {
    const leaf = document.createElement('div');
    leaf.className = 'fb-leaf';
    leaf.dataset.leafIndex = String(idx + 1);
    leaf.innerHTML = `
      <div class="fb-face fb-front fb-paper-sheet">
        <div class="fb-sheet-head">
          <span class="fb-sender-badge">${letter.sender} · ${letter.role}</span>
          <div class="fb-stamp-frame">
            <img src="${letter.stampPhoto}" alt="Bu Yuli" />
            <span>17·12</span>
          </div>
        </div>
        <div class="fb-scrap-photo" data-inspect-src="${letter.photo}" data-inspect-caption="${letter.photoCaption}" title="Ketuk foto untuk memperbesar">
          <span class="paper-clip" aria-hidden="true"></span>
          <img src="${letter.photo}" alt="${letter.photoCaption}" style="object-position: ${letter.photoFocal};" />
          <span class="scrap-caption">${letter.photoCaption} · Ketuk untuk perbesar</span>
        </div>
        <div class="fb-letter-scroll">
          ${this.renderBody(letter.body)}
          <div class="fb-signature">${letter.signature}</div>
        </div>
        <div class="fb-sheet-foot">
          <span>Hal. ${letter.pageNum} / 0${STUDENT_LETTERS.length}</span>
          <span class="fb-curl-hint">Geser kiri untuk halaman berikutnya →</span>
        </div>
      </div>
      <div class="fb-face fb-back fb-paper-back">
        <div class="fb-back-ornament">
          <span class="fb-back-monogram">D &amp; N</span>
          <span class="fb-back-note">Dari anak wali 11 TJKT 1</span>
        </div>
      </div>
    `;
    return leaf;
  }

  private buildDOM(): void {
    this.stageEl.innerHTML = '';
    const book = document.createElement('div');
    book.className = 'fb-book';

    // Cover Leaf (index 0)
    const coverLeaf = document.createElement('div');
    coverLeaf.className = 'fb-leaf fb-cover-leaf';
    coverLeaf.dataset.leafIndex = '0';
    coverLeaf.innerHTML = `
      <div class="fb-face fb-front fb-velvet-cover">
        <div class="fb-cover-border">
          <div class="fb-cover-kicker">ALBUM SURAT • 11 TJKT 1</div>
          <h3 class="fb-cover-script">Dya &amp; Nanda</h3>
          <div class="fb-cover-arch">
            <img src="./photos/akad_02.jpg" alt="Dya dan Nanda" style="object-position: 50% 60%;" />
          </div>
          <p class="fb-cover-sub">Kesan &amp; pesan tulus dari Fendy, Dias, Bayu, dan Apri untuk Bu Yuli.</p>
          <span class="fb-cover-cta">Geser / Ketuk untuk membuka →</span>
        </div>
      </div>
      <div class="fb-face fb-back fb-paper-back">
        <div class="fb-back-ornament">
          <span class="fb-back-monogram">17 · 12 · 2026</span>
          <span class="fb-back-note">Kamis Bahagia, Bu Yuli</span>
        </div>
      </div>
    `;
    book.appendChild(coverLeaf);

    STUDENT_LETTERS.forEach((letter, idx) => {
      book.appendChild(this.buildLetterLeaf(letter, idx));
    });

    // Final Back Inside Base
    const endBase = document.createElement('div');
    endBase.className = 'fb-end-base';
    endBase.innerHTML = `
      <div class="fb-end-inner">
        <span class="fb-cover-kicker">AKHIR SURAT 11 TJKT 1</span>
        <h4 class="fb-end-script">Barakallah, Bu Yuli</h4>
        <p>Semua surat dari Fendy, Dias, Bayu, dan Apri sudah terbaca. Lanjutkan perjalanan menuju Pos Puzzle Foto Akad!</p>
        <button type="button" class="btn-velvet-gold" id="fb-next-pos-btn">
          <span>Lanjut ke Puzzle Foto Akad</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    `;
    book.appendChild(endBase);

    this.stageEl.appendChild(book);
    this.leaves = Array.from(book.querySelectorAll<HTMLElement>('.fb-leaf'));
    this.totalLeaves = this.leaves.length;

    const nextPosBtn = endBase.querySelector('#fb-next-pos-btn') as HTMLButtonElement;
    nextPosBtn.addEventListener('click', () => {
      this.sound.playSummitChime();
      this.onFinishReading?.();
    });

    book.querySelectorAll<HTMLElement>('.fb-scrap-photo').forEach((photoCard) => {
      photoCard.addEventListener('click', (e) => {
        e.stopPropagation();
        const src = photoCard.dataset.inspectSrc;
        const caption = photoCard.dataset.inspectCaption ?? '';
        if (src) this.onInspectPhoto?.(src, caption);
      });
    });
  }

  private syncZIndices(): void {
    this.leaves.forEach((leaf, idx) => {
      if (idx < this.currentLeaf) {
        leaf.style.zIndex = String(10 + idx);
        leaf.classList.add('flipped');
      } else {
        leaf.style.zIndex = String(50 + (this.totalLeaves - idx));
        leaf.classList.remove('flipped');
      }
    });
  }

  public nextPage(): void {
    if (this.isAnimating || this.currentLeaf >= this.totalLeaves) return;
    this.isAnimating = true;
    const leaf = this.leaves[this.currentLeaf];
    leaf.style.zIndex = '90';
    this.sound.playPageTurn();

    gsap.to(leaf, {
      rotateY: -178,
      duration: 0.78,
      ease: 'power3.inOut',
      onComplete: () => {
        this.currentLeaf += 1;
        this.isAnimating = false;
        this.syncZIndices();
        this.updateIndicator();
      },
    });
  }

  public prevPage(): void {
    if (this.isAnimating || this.currentLeaf <= 0) return;
    this.isAnimating = true;
    const idx = this.currentLeaf - 1;
    const leaf = this.leaves[idx];
    leaf.style.zIndex = '90';
    this.sound.playPageTurn();

    gsap.to(leaf, {
      rotateY: 0,
      duration: 0.78,
      ease: 'power3.inOut',
      onComplete: () => {
        this.currentLeaf -= 1;
        this.isAnimating = false;
        this.syncZIndices();
        this.updateIndicator();
      },
    });
  }

  public jumpToLeaf(target: number): void {
    if (this.isAnimating) return;
    const clamped = Math.max(0, Math.min(this.totalLeaves, target));
    if (clamped === this.currentLeaf) return;
    this.isAnimating = true;
    this.sound.playPageTurn();

    const tl = gsap.timeline({
      onComplete: () => {
        this.currentLeaf = clamped;
        this.isAnimating = false;
        this.syncZIndices();
        this.updateIndicator();
      },
    });

    this.leaves.forEach((leaf, idx) => {
      const shouldFlip = idx < clamped;
      tl.to(leaf, { rotateY: shouldFlip ? -178 : 0, duration: 0.58, ease: 'power3.inOut' }, 0);
    });
  }

  private updateIndicator(): void {
    const names = ['Sampul Album', ...STUDENT_LETTERS.map((l) => `Pesan ${l.sender}`), 'Penutup Surat'];
    this.indicatorEl.textContent = names[this.currentLeaf] ?? '';
  }

  private bindInteractions(): void {
    this.stageEl.addEventListener('pointerdown', (e) => {
      if (this.isAnimating) return;
      const target = e.target as HTMLElement;
      if (target.closest('button') || target.closest('.fb-letter-scroll')) {
        // Allow scrolling inside long text unless dragging near edges
        if (target.closest('button')) return;
      }
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragLockedAxis = null;
      this.dragDirection = null;
      this.activeDragLeafIdx = -1;
      this.dragProgress = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || this.isAnimating) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;

      if (!this.dragLockedAxis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        this.dragLockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
      if (this.dragLockedAxis !== 'x') return;

      if (!this.dragDirection) {
        if (dx < 0 && this.currentLeaf < this.totalLeaves) {
          this.dragDirection = 'next';
          this.activeDragLeafIdx = this.currentLeaf;
          this.leaves[this.activeDragLeafIdx].style.zIndex = '95';
        } else if (dx > 0 && this.currentLeaf > 0) {
          this.dragDirection = 'prev';
          this.activeDragLeafIdx = this.currentLeaf - 1;
          this.leaves[this.activeDragLeafIdx].style.zIndex = '95';
        } else {
          return;
        }
      }

      const width = Math.max(240, this.stageEl.clientWidth * 0.72);
      if (this.dragDirection === 'next') {
        this.dragProgress = Math.max(0, Math.min(1, -dx / width));
        gsap.set(this.leaves[this.activeDragLeafIdx], { rotateY: -178 * this.dragProgress });
      } else {
        this.dragProgress = Math.max(0, Math.min(1, dx / width));
        gsap.set(this.leaves[this.activeDragLeafIdx], { rotateY: -178 * (1 - this.dragProgress) });
      }
    });

    window.addEventListener('pointerup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.dragLockedAxis !== 'x' || this.activeDragLeafIdx < 0) return;

      const leaf = this.leaves[this.activeDragLeafIdx];
      this.isAnimating = true;
      const completeTurn = this.dragProgress > 0.24;

      if (this.dragDirection === 'next') {
        if (completeTurn) {
          this.sound.playPageTurn();
          gsap.to(leaf, {
            rotateY: -178,
            duration: 0.45,
            ease: 'power2.out',
            onComplete: () => {
              this.currentLeaf += 1;
              this.isAnimating = false;
              this.syncZIndices();
              this.updateIndicator();
            },
          });
        } else {
          gsap.to(leaf, {
            rotateY: 0,
            duration: 0.35,
            ease: 'power2.out',
            onComplete: () => {
              this.isAnimating = false;
              this.syncZIndices();
            },
          });
        }
      } else if (this.dragDirection === 'prev') {
        if (completeTurn) {
          this.sound.playPageTurn();
          gsap.to(leaf, {
            rotateY: 0,
            duration: 0.45,
            ease: 'power2.out',
            onComplete: () => {
              this.currentLeaf -= 1;
              this.isAnimating = false;
              this.syncZIndices();
              this.updateIndicator();
            },
          });
        } else {
          gsap.to(leaf, {
            rotateY: -178,
            duration: 0.35,
            ease: 'power2.out',
            onComplete: () => {
              this.isAnimating = false;
              this.syncZIndices();
            },
          });
        }
      }
    });
  }
}
