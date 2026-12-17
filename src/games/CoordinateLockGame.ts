import type { SoundEngine } from '../audio/SoundEngine';

interface TrailChallenge {
  label: string;
  baseX: number; // horizontal distance (km)
  heightY: number; // summit elevation (m scaled)
  targetAngle: number; // degrees
  hint: string;
}

const CHALLENGE: TrailChallenge = {
  label: 'Klinometer Sudut Elevasi — Basecamp XI TJKT 1 → Puncak Akad',
  baseX: 4,
  heightY: 4,
  targetAngle: 45,
  hint: 'Ingat klinometer & tan(θ) = tinggi / jarak! Jika jarak mendatar = 4 dan tinggi puncak = 4, maka tan(θ) = 1 → bidik sudut 45°.',
};

/**
 * Interactive Math × Trail Run Gate (Poin 3: Koordinat Hati / Klinometer Sudut Elevasi).
 * Bu Yuli aims the clinometer elevation angle (drag directly on canvas or slide dial)
 * to lock onto the Summit Peak so the trail runner can sprint up and unlock the 3D Letter FlipBook.
 */
export class CoordinateLockGame {
  private readonly host: HTMLElement;
  private readonly sound: SoundEngine;
  private readonly onUnlocked: () => void;

  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private angleSlider!: HTMLInputElement;
  private angleReadout!: HTMLElement;
  private tanReadout!: HTMLElement;
  private statusEl!: HTMLElement;
  private launchBtn!: HTMLButtonElement;

  private currentAngle = 22;
  private runnerProgress = 0; // 0..1 when running up the slope
  private isRunning = false;
  private isSolved = false;
  private isDraggingCanvas = false;
  private rafId = 0;

  constructor(host: HTMLElement, sound: SoundEngine, onUnlocked: () => void) {
    this.host = host;
    this.sound = sound;
    this.onUnlocked = onUnlocked;
    this.render();
    this.bind();
    this.draw();
  }

  private render(): void {
    this.host.innerHTML = `
      <div class="klinometer-stage">
        <div class="klinometer-head">
          <div class="klinometer-kicker">POS 01 • KLINOMETER &amp; KOMPAS TRAIL</div>
          <h2 class="editorial-title">Bidik Sudut Puncak Akad</h2>
          <p class="editorial-lead">
            Sentuh &amp; geser arah bidik di peta gunung (atau atur busur klinometer) hingga garis lintasan pelari menyentuh titik <strong>Puncak (4, 4)</strong> untuk membuka surat 11 TJKT 1.
          </p>
        </div>

        <div class="klinometer-canvas-wrap">
          <canvas class="klinometer-canvas" id="klino-canvas" width="680" height="330"></canvas>
          <div class="klino-floating-eq" aria-live="polite">
            <span class="eq-chip">θ = <strong id="klino-deg">22°</strong></span>
            <span class="eq-chip">tan(θ) = <strong id="klino-tan">0.40</strong></span>
            <span class="eq-chip target-chip">Target: (4, 4) → tan θ = 1.00</span>
          </div>
        </div>

        <div class="klinometer-controls">
          <label class="angle-dial-label" for="klino-slider">
            <span>Geser Sudut Elevasi (θ)</span>
            <span class="dial-hint">10° — 75°</span>
          </label>
          <input id="klino-slider" class="gold-slider" type="range" min="10" max="75" step="1" value="22" />

          <p class="klino-status" id="klino-status">${CHALLENGE.hint}</p>

          <div class="klino-actions">
            <button type="button" class="btn-velvet-gold" id="klino-launch">
              <span class="btn-label">Lari ke Puncak &amp; Buka Surat</span>
              <span class="btn-arrow" aria-hidden="true">↗</span>
            </button>
            <button type="button" class="btn-ghost-link" id="klino-skip">
              Langsung buka surat
            </button>
          </div>
        </div>
      </div>
    `;

    this.canvas = this.host.querySelector('#klino-canvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    this.angleSlider = this.host.querySelector('#klino-slider') as HTMLInputElement;
    this.angleReadout = this.host.querySelector('#klino-deg') as HTMLElement;
    this.tanReadout = this.host.querySelector('#klino-tan') as HTMLElement;
    this.statusEl = this.host.querySelector('#klino-status') as HTMLElement;
    this.launchBtn = this.host.querySelector('#klino-launch') as HTMLButtonElement;
  }

  private bind(): void {
    const updateAngle = (deg: number) => {
      if (this.isRunning || this.isSolved) return;
      const clamped = Math.max(10, Math.min(75, Math.round(deg)));
      if (clamped !== this.currentAngle) {
        this.currentAngle = clamped;
        this.angleSlider.value = String(clamped);
        this.syncReadout();
        this.draw();
      }
    };

    this.angleSlider.addEventListener('input', () => {
      updateAngle(Number(this.angleSlider.value));
    });

    const aimFromPointer = (clientX: number, clientY: number) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const px = (clientX - rect.left) * scaleX;
      const py = (clientY - rect.top) * scaleY;
      const originX = 76;
      const originY = 278;
      const dx = Math.max(12, px - originX);
      const dy = Math.max(10, originY - py);
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      updateAngle(deg);
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDraggingCanvas = true;
      this.canvas.setPointerCapture(e.pointerId);
      aimFromPointer(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDraggingCanvas) return;
      aimFromPointer(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointerup', () => {
      this.isDraggingCanvas = false;
    });

    this.launchBtn.addEventListener('click', () => this.tryLaunchRunner());

    const skipBtn = this.host.querySelector('#klino-skip') as HTMLButtonElement;
    skipBtn.addEventListener('click', () => {
      this.sound.playTileSnap();
      this.onUnlocked();
    });
  }

  private syncReadout(): void {
    const rad = (this.currentAngle * Math.PI) / 180;
    const tanVal = Math.tan(rad);
    this.angleReadout.textContent = `${this.currentAngle}°`;
    this.tanReadout.textContent = tanVal.toFixed(2);

    const diff = Math.abs(this.currentAngle - CHALLENGE.targetAngle);
    if (diff <= 2) {
      this.statusEl.textContent = 'Tepat di sudut elevasi 45° (tan θ = 1)! Tekan "Lari ke Puncak" sekarang.';
      this.statusEl.classList.add('locked');
    } else if (this.currentAngle < CHALLENGE.targetAngle) {
      this.statusEl.textContent = `Sudut ${this.currentAngle}° masih terlalu landai — naikkan sedikit lagi menuju puncak (4, 4).`;
      this.statusEl.classList.remove('locked');
    } else {
      this.statusEl.textContent = `Sudut ${this.currentAngle}° terlalu curam — turunkan sedikit agar pas menyentuh Puncak Akad.`;
      this.statusEl.classList.remove('locked');
    }
  }

  private tryLaunchRunner(): void {
    if (this.isRunning) return;
    const diff = Math.abs(this.currentAngle - CHALLENGE.targetAngle);
    if (diff > 3) {
      this.sound.playError();
      this.statusEl.textContent = `Belum pas di puncak! Coba arahkan klinometer ke sekitar 45° (saat ini ${this.currentAngle}°).`;
      this.canvas.classList.remove('shake');
      void this.canvas.offsetWidth;
      this.canvas.classList.add('shake');
      return;
    }

    // Snap cleanly to 45° and animate trail runner climbing to the summit!
    this.currentAngle = 45;
    this.angleSlider.value = '45';
    this.syncReadout();
    this.isRunning = true;
    this.runnerProgress = 0;
    this.sound.playSummitChime();
    this.statusEl.textContent = 'Melesat mendaki jalur Puncak Akad...';

    const startTime = performance.now();
    const duration = 1150;
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      // Smooth easeOutCubic sprint
      this.runnerProgress = 1 - Math.pow(1 - p, 3);
      this.draw();
      if (p < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.isRunning = false;
        this.isSolved = true;
        this.statusEl.textContent = 'Puncak tercapai! Membuka surat 3D dari Fendy, Dias, Bayu & Apri...';
        window.setTimeout(() => this.onUnlocked(), 550);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private draw(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const originX = 76;
    const originY = 278;
    const unit = 50; // 4 units = 200px right & 200px up
    const peakX = originX + CHALLENGE.baseX * unit;
    const peakY = originY - CHALLENGE.heightY * unit;

    // 1. Subtle Cartesian Coordinate Grid
    ctx.strokeStyle = 'rgba(244, 213, 141, 0.11)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= 11; gx++) {
      const x = originX + gx * unit;
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x, originY);
      ctx.stroke();
    }
    for (let gy = 0; gy <= 5; gy++) {
      const y = originY - gy * unit;
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(w - 28, y);
      ctx.stroke();
    }

    // 2. Crimson-Gold Mountain Silhouette behind Summit
    const mtnGrad = ctx.createLinearGradient(0, peakY - 12, 0, originY);
    mtnGrad.addColorStop(0, 'rgba(201, 162, 77, 0.28)');
    mtnGrad.addColorStop(1, 'rgba(92, 14, 30, 0.12)');
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.quadraticCurveTo(originX + 95, originY - 58, peakX, peakY);
    ctx.quadraticCurveTo(peakX + 85, peakY + 55, peakX + 190, originY - 40);
    ctx.lineTo(w - 24, originY);
    ctx.closePath();
    ctx.fillStyle = mtnGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(223, 190, 118, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 3. Axes (X = Jarak Mendatar, Y = Ketinggian)
    ctx.strokeStyle = 'rgba(251, 244, 233, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(originX, 24);
    ctx.lineTo(originX, originY);
    ctx.lineTo(w - 26, originY);
    ctx.stroke();

    // Axis ticks (1..4)
    ctx.fillStyle = 'rgba(251, 244, 233, 0.65)';
    ctx.font = '12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 1; i <= 4; i++) {
      ctx.fillText(String(i), originX + i * unit, originY + 18);
      ctx.fillText(String(i), originX - 18, originY - i * unit + 4);
    }
    ctx.fillText('Basecamp (0,0)', originX + 18, originY + 34);

    // 4. Clinometer Protractor Arc at Basecamp
    const rad = (this.currentAngle * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(originX, originY, 44, -rad, 0, false);
    ctx.strokeStyle = '#f4d58d';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fde6a8';
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.currentAngle}°`, originX + 49, originY - 12);

    // 5. Right-Triangle Helper Dashed Lines for Peak (4, 4)
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = 'rgba(244, 213, 141, 0.32)';
    ctx.beginPath();
    ctx.moveTo(peakX, originY);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(originX, peakY);
    ctx.stroke();
    ctx.restore();

    // 6. Live Aimed Ray / Trail Trajectory
    const rayLen = 283;
    const endX = originX + Math.cos(rad) * rayLen;
    const endY = originY - Math.sin(rad) * rayLen;
    const isLocked = Math.abs(this.currentAngle - CHALLENGE.targetAngle) <= 2;

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = isLocked ? '#fde68a' : 'rgba(251, 244, 233, 0.68)';
    ctx.lineWidth = isLocked ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.restore();

    // 7. Summit Marker Flag at (4, 4)
    ctx.beginPath();
    ctx.arc(peakX, peakY, isLocked ? 14 : 10, 0, Math.PI * 2);
    ctx.fillStyle = isLocked ? 'rgba(253, 230, 138, 0.28)' : 'rgba(223, 190, 118, 0.16)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(peakX, peakY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = isLocked ? '#fef08a' : '#dfbe76';
    ctx.fill();

    ctx.fillStyle = '#fbf4e9';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('▲ Puncak Akad (4, 4)', peakX + 14, peakY - 4);

    // 8. Animated Trail Runner Dot Climbing along the Slope
    const rx = originX + (peakX - originX) * this.runnerProgress;
    const ry = originY + (peakY - originY) * this.runnerProgress;
    if (this.runnerProgress > 0) {
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(rx, ry);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fbf4e9';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#c9a24d';
    ctx.stroke();
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
  }
}
