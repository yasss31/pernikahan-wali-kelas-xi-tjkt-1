import type { SoundEngine } from '../audio/SoundEngine';

const PUZZLE_PHOTOS = [
  { label: 'Foto Akad I', src: './photos/akad_02.jpg', cropYRatio: 0.34 },
  { label: 'Foto Akad II', src: './photos/akad_01.jpg', cropYRatio: 0.34 },
];

/**
 * Interactive 3x3 Wedding Photo Swap Puzzle (Poin 4: Puzzle Foto Akad).
 * Pre-crops the portrait akad photo into a crisp 1:1 square centered directly on
 * Dya & Nanda's faces and backdrop so there is zero stretching or face cropping.
 */
export class AkadPuzzleGame {
  private readonly host: HTMLElement;
  private readonly sound: SoundEngine;
  private readonly onComplete: () => void;

  private photoIdx = 0;
  private croppedUrls: (string | null)[] = [null, null];
  private order: number[] = [];
  private selectedIndex: number | null = null;
  private moves = 0;
  private isPeeking = false;
  private isSolved = false;

  private gridEl!: HTMLElement;
  private movesEl!: HTMLElement;
  private statusEl!: HTMLElement;
  private peekEl!: HTMLImageElement;

  constructor(host: HTMLElement, sound: SoundEngine, onComplete: () => void) {
    this.host = host;
    this.sound = sound;
    this.onComplete = onComplete;
    this.shuffleOrder();
    this.render();
    this.bind();
    void this.loadActivePhoto();
  }

  private async getSquareCroppedDataUrl(index: number): Promise<string> {
    if (this.croppedUrls[index]) return this.croppedUrls[index] as string;
    const item = PUZZLE_PHOTOS[index];
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const size = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - size) / 2;
        const maxSy = Math.max(0, img.naturalHeight - size);
        const sy = Math.min(maxSy, Math.max(0, img.naturalHeight * item.cropYRatio));
        const canvas = document.createElement('canvas');
        canvas.width = 720;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, sx, sy, size, size, 0, 0, 720, 720);
          const url = canvas.toDataURL('image/jpeg', 0.92);
          this.croppedUrls[index] = url;
          resolve(url);
        } else {
          resolve(item.src);
        }
      };
      img.onerror = () => resolve(item.src);
      img.src = item.src;
    });
  }

  private async loadActivePhoto(): Promise<void> {
    const url = await this.getSquareCroppedDataUrl(this.photoIdx);
    this.peekEl.src = url;
    this.drawGrid(url);
  }

  private shuffleOrder(): void {
    const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const swaps: [number, number][] = [
      [0, 4],
      [1, 7],
      [2, 5],
      [3, 8],
      [6, 1],
    ];
    swaps.forEach(([a, b]) => {
      [arr[a], arr[b]] = [arr[b], arr[a]];
    });
    this.order = arr;
    this.selectedIndex = null;
    this.moves = 0;
    this.isSolved = false;
  }

  private render(): void {
    this.host.innerHTML = `
      <div class="puzzle-stage">
        <div class="puzzle-meta">
          <div class="klinometer-kicker">POS 03 • PUZZLE FOTO AKAD DYA &amp; NANDA</div>
          <h2 class="editorial-title">Susun Momen Bahagia</h2>
          <p class="editorial-lead">
            Ketuk <strong>dua potongan foto</strong> untuk menukar posisinya hingga foto akad Bu Yuli &amp; Mas Nanda tersusun utuh, lalu nikmati puncak doa &amp; galeri lengkap.
          </p>

          <div class="puzzle-toolbar">
            <span class="eq-chip">Langkah: <strong id="pz-moves">0</strong></span>
            <button type="button" class="btn-chip-gold" id="pz-peek">Intip Foto Asli</button>
            <button type="button" class="btn-chip-gold" id="pz-switch">Ganti Pose Akad</button>
            <button type="button" class="btn-chip-gold" id="pz-shuffle">Acak Ulang</button>
          </div>
          <p class="klino-status" id="pz-status">Pilih satu potongan, lalu ketuk potongan tujuan untuk menukar.</p>
          <div class="klino-actions">
            <button type="button" class="btn-ghost-link" id="pz-skip">
              Langsung menuju Puncak Doa &amp; Galeri →
            </button>
          </div>
        </div>

        <div class="puzzle-board-wrap">
          <div class="puzzle-frame-arch">
            <div class="puzzle-grid" id="pz-grid" role="grid" aria-label="Puzzle Foto Akad 3x3"></div>
            <img class="puzzle-peek-img" id="pz-peek-img" src="" alt="Referensi Foto Akad Dya dan Nanda" />
          </div>
          <div class="puzzle-caption-strip">
            <span>Dya &amp; Nanda</span>
            <span>17 · 12 · 2026</span>
          </div>
        </div>
      </div>
    `;

    this.gridEl = this.host.querySelector('#pz-grid') as HTMLElement;
    this.movesEl = this.host.querySelector('#pz-moves') as HTMLElement;
    this.statusEl = this.host.querySelector('#pz-status') as HTMLElement;
    this.peekEl = this.host.querySelector('#pz-peek-img') as HTMLImageElement;
  }

  private bind(): void {
    const peekBtn = this.host.querySelector('#pz-peek') as HTMLButtonElement;
    peekBtn.addEventListener('click', () => {
      this.sound.playTileSnap();
      this.isPeeking = !this.isPeeking;
      this.peekEl.classList.toggle('visible', this.isPeeking);
      peekBtn.textContent = this.isPeeking ? 'Tutup Intipan' : 'Intip Foto Asli';
    });

    const switchBtn = this.host.querySelector('#pz-switch') as HTMLButtonElement;
    switchBtn.addEventListener('click', () => {
      this.sound.playTileSnap();
      this.photoIdx = (this.photoIdx + 1) % PUZZLE_PHOTOS.length;
      void this.loadActivePhoto();
    });

    const shuffleBtn = this.host.querySelector('#pz-shuffle') as HTMLButtonElement;
    shuffleBtn.addEventListener('click', () => {
      this.sound.playTileSnap();
      this.shuffleOrder();
      this.movesEl.textContent = '0';
      this.statusEl.textContent = 'Puzzle diacak ulang. Ketuk dua potongan untuk menukar posisi.';
      this.statusEl.classList.remove('locked');
      void this.loadActivePhoto();
    });

    const skipBtn = this.host.querySelector('#pz-skip') as HTMLButtonElement;
    skipBtn.addEventListener('click', () => {
      this.sound.playSummitChime();
      this.onComplete();
    });
  }

  private drawGrid(srcUrl: string): void {
    this.gridEl.innerHTML = '';

    this.order.forEach((tileVal, slotIndex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'puzzle-tile';
      if (this.selectedIndex === slotIndex) btn.classList.add('selected');
      if (tileVal === slotIndex) btn.classList.add('correct');

      const col = tileVal % 3;
      const row = Math.floor(tileVal / 3);
      btn.style.backgroundImage = `url("${srcUrl}")`;
      btn.style.backgroundSize = '300% 300%';
      btn.style.backgroundPosition = `${col * 50}% ${row * 50}%`;
      btn.setAttribute('aria-label', `Potongan ${slotIndex + 1}`);

      btn.addEventListener('click', () => this.handleTileClick(slotIndex, srcUrl));
      this.gridEl.appendChild(btn);
    });
  }

  private handleTileClick(slotIndex: number, srcUrl: string): void {
    if (this.isSolved || this.isPeeking) return;

    if (this.selectedIndex === null) {
      this.selectedIndex = slotIndex;
      this.sound.playTileSnap();
      this.drawGrid(srcUrl);
      return;
    }

    if (this.selectedIndex === slotIndex) {
      this.selectedIndex = null;
      this.drawGrid(srcUrl);
      return;
    }

    const a = this.selectedIndex;
    [this.order[a], this.order[slotIndex]] = [this.order[slotIndex], this.order[a]];
    this.selectedIndex = null;
    this.moves += 1;
    this.movesEl.textContent = String(this.moves);
    this.sound.playTileSnap();
    this.drawGrid(srcUrl);

    const solved = this.order.every((val, idx) => val === idx);
    if (solved) {
      this.isSolved = true;
      this.sound.playSummitChime();
      this.statusEl.textContent = `Sempurna dalam ${this.moves} langkah! Membuka Puncak Doa & Scrapbook Dya & Nanda...`;
      this.statusEl.classList.add('locked');
      this.gridEl.classList.add('solved');
      window.setTimeout(() => this.onComplete(), 1100);
    }
  }
}
