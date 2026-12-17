import './style.css';
import gsap from 'gsap';
import { SoundEngine } from './audio/SoundEngine';
import { WeddingFlipBook } from './components/WeddingFlipBook';
import {
  HOME_AKAD_PHOTOS,
  SCRAPBOOK_PHOTOS,
  SUMMIT_BLESSINGS,
  WEDDING_PIN,
} from './data/content';
import { AkadPuzzleGame } from './games/AkadPuzzleGame';
import { CoordinateLockGame } from './games/CoordinateLockGame';
import { CrimsonWorld3D, type WorldSceneMode } from './three/CrimsonWorld3D';

type HubViewId = 'home' | 'math' | 'letters' | 'puzzle' | 'summit';

let currentHubView: HubViewId = 'home';
let pinBuffer = '';
let activePosePrimary = true;

// Elements
const ambientVeil = document.getElementById('ambient-photo-veil') as HTMLElement;
const stageLock = document.getElementById('stage-lock') as HTMLElement;
const stageEnvelope = document.getElementById('stage-envelope') as HTMLElement;
const mainShell = document.getElementById('main-shell') as HTMLElement;
const pinBeads = Array.from(document.querySelectorAll<HTMLElement>('#pin-beads .pin-bead'));
const pinFeedback = document.getElementById('pin-feedback') as HTMLElement;

const miniDisc = document.getElementById('mini-disc') as HTMLElement;
const topVinylLabel = document.getElementById('top-vinyl-label') as HTMLElement;
const vinylDisc = document.getElementById('vinyl-disc') as HTMLElement;
const vinylTonearm = document.getElementById('vinyl-tonearm') as HTMLElement;
const vinylPlayIcon = document.getElementById('vinyl-play-icon') as HTMLElement;
const vinylPlayText = document.getElementById('vinyl-play-text') as HTMLElement;

const lightboxModal = document.getElementById('lightbox-modal') as HTMLElement;
const lightboxImg = document.getElementById('lightbox-img') as HTMLImageElement;
const lightboxCaption = document.getElementById('lightbox-caption') as HTMLElement;

// Sync Vinyl UI with Audio State
function syncAudioUI(playing: boolean): void {
  miniDisc.classList.toggle('spinning', playing);
  vinylDisc.classList.toggle('spinning', playing);
  vinylTonearm.classList.toggle('playing', playing);
  topVinylLabel.textContent = playing ? 'Musik Aktif' : 'Putar Musik';
  vinylPlayIcon.textContent = playing ? '❚❚' : '▶';
  vinylPlayText.textContent = playing ? 'Jeda Piringan' : 'Putar Piringan';
}

const sound = new SoundEngine(syncAudioUI);

// Initialize Three.js Crimson Alpine & 3D Envelope World
const world3D = new CrimsonWorld3D(
  document.getElementById('world-3d-canvas') as HTMLElement,
  () => handleOpenEnvelope(),
);

// Populate Moving Background Photo Ribbons
function initBackgroundRibbons(): void {
  const track1 = document.getElementById('ribbon-track-1');
  const track2 = document.getElementById('ribbon-track-2');
  const pool = [...SCRAPBOOK_PHOTOS, ...SCRAPBOOK_PHOTOS];
  if (track1) {
    track1.innerHTML = pool.map((p) => `<img src="${p.src}" alt="" loading="lazy" />`).join('');
  }
  if (track2) {
    track2.innerHTML = [...pool]
      .reverse()
      .map((p) => `<img src="${p.src}" alt="" loading="lazy" />`)
      .join('');
  }
}

// ==================== STAGE 0: PIN GATE (17122026) ====================
function updatePinDisplay(): void {
  pinBeads.forEach((bead, idx) => {
    bead.classList.toggle('filled', idx < pinBuffer.length);
  });
}

function submitPinDigit(key: string): void {
  if (key === 'clear') {
    pinBuffer = '';
    pinFeedback.textContent = 'Petunjuk: DDMMYYYY hari ini';
    pinFeedback.classList.remove('error');
    sound.playKeypad(0);
    updatePinDisplay();
    return;
  }

  if (key === 'back') {
    pinBuffer = pinBuffer.slice(0, -1);
    sound.playKeypad(1);
    updatePinDisplay();
    return;
  }

  if (pinBuffer.length >= 8) return;
  pinBuffer += key;
  sound.playKeypad(Number(key) || 0);
  updatePinDisplay();

  if (pinBuffer.length === 8) {
    if (pinBuffer === WEDDING_PIN) {
      pinFeedback.textContent = 'Tanggal terverifikasi! Menyiapkan amplop 3D...';
      pinFeedback.classList.remove('error');
      sound.playSummitChime();
      world3D.triggerCelebrationBurst();
      window.setTimeout(() => enterEnvelopeStage(), 480);
    } else {
      sound.playError();
      pinFeedback.textContent = 'Kode belum tepat — coba 17122026 (17 Des 2026)';
      pinFeedback.classList.add('error');
      gsap.fromTo(
        '.lock-arch-shell',
        { x: -8 },
        { x: 0, duration: 0.35, ease: 'elastic.out(1.2, 0.3)' },
      );
      window.setTimeout(() => {
        pinBuffer = '';
        updatePinDisplay();
      }, 650);
    }
  }
}

document.querySelectorAll<HTMLButtonElement>('#keypad-grid .key-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.key;
    if (key) submitPinDigit(key);
  });
});

window.addEventListener('keydown', (e) => {
  if (!stageLock.classList.contains('active')) return;
  if (/^[0-9]$/.test(e.key)) submitPinDigit(e.key);
  if (e.key === 'Backspace') submitPinDigit('back');
  if (e.key === 'Escape') submitPinDigit('clear');
});

// ==================== STAGE 1: 3D VELVET ENVELOPE ====================
function enterEnvelopeStage(): void {
  stageLock.classList.remove('active');
  ambientVeil.classList.add('dimmed');
  world3D.setMode('envelope');
  stageEnvelope.classList.add('active');

  gsap.fromTo(
    '#stage-envelope .envelope-hud-top',
    { y: -20, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' },
  );
  gsap.fromTo(
    '#stage-envelope .envelope-hud-bottom',
    { y: 24, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.75, delay: 0.15, ease: 'power3.out' },
  );
}

let envelopeTriggered = false;
function handleOpenEnvelope(): void {
  if (envelopeTriggered) return;
  envelopeTriggered = true;
  sound.playWaxCrack();
  void sound.startBgmIfIdle();

  world3D.openEnvelope3D(() => {
    stageEnvelope.classList.remove('active');
    mainShell.hidden = false;
    switchHubView('home', true);
  });
}

document.getElementById('btn-open-wax')?.addEventListener('click', handleOpenEnvelope);

// ==================== MAIN HUB NAVIGATION (NON-PASSIVE) ====================
let flipBookInstance: WeddingFlipBook | null = null;
let mathGameMounted = false;
let puzzleGameMounted = false;

function switchHubView(next: HubViewId, instant = false): void {
  currentHubView = next;

  // Update 3D World camera flight
  world3D.setMode(next as WorldSceneMode);

  // Lazy-mount interactive games & FlipBook
  if (next === 'math' && !mathGameMounted) {
    mathGameMounted = true;
    const host = document.getElementById('math-game-host') as HTMLElement;
    new CoordinateLockGame(host, sound, () => {
      world3D.triggerCelebrationBurst();
      switchHubView('letters');
    });
  }

  if (next === 'letters' && !flipBookInstance) {
    flipBookInstance = new WeddingFlipBook(
      document.getElementById('flipbook-stage') as HTMLElement,
      document.getElementById('fb-indicator') as HTMLElement,
      sound,
      () => switchHubView('puzzle'),
      (src, caption) => openLightbox(src, caption),
    );
  }

  if (next === 'puzzle' && !puzzleGameMounted) {
    puzzleGameMounted = true;
    const host = document.getElementById('puzzle-game-host') as HTMLElement;
    new AkadPuzzleGame(host, sound, () => {
      world3D.triggerCelebrationBurst();
      switchHubView('summit');
    });
  }

  // Switch active DOM view smoothly with GSAP crossfade
  document.querySelectorAll<HTMLElement>('.hub-view').forEach((view) => {
    const isTarget = view.id === `view-${next}`;
    if (isTarget) {
      view.classList.add('active');
      gsap.killTweensOf(view);
      gsap.fromTo(
        view,
        { opacity: 0, y: instant ? 0 : 14 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'expo.out' },
      );
    } else {
      view.classList.remove('active');
    }
  });

  // Update bottom trail compass waypoints
  document.querySelectorAll<HTMLButtonElement>('.wp-node').forEach((node) => {
    node.classList.toggle('active', node.dataset.target === next);
  });
}

// Waypoint clicks
document.querySelectorAll<HTMLButtonElement>('.wp-node').forEach((node) => {
  node.addEventListener('click', () => {
    const target = node.dataset.target as HubViewId | undefined;
    if (!target || target === currentHubView) return;
    sound.playTileSnap();
    switchHubView(target);
  });
});

// Home primary CTA → Klinometer Math Gate
document.getElementById('cta-start-journey')?.addEventListener('click', () => {
  sound.playTileSnap();
  switchHubView('math');
});

// Swap Hero Akad Pose interactively
function toggleHeroAkadPose(): void {
  const img = document.getElementById('hero-akad-img') as HTMLImageElement;
  if (!img) return;
  sound.playTileSnap();
  activePosePrimary = !activePosePrimary;
  gsap.to(img, {
    opacity: 0.2,
    duration: 0.18,
    onComplete: () => {
      img.src = activePosePrimary ? HOME_AKAD_PHOTOS.primary : HOME_AKAD_PHOTOS.secondary;
      gsap.to(img, { opacity: 1, duration: 0.28 });
    },
  });
}

document.getElementById('hero-arch-card')?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).id === 'btn-swap-pose') return;
  toggleHeroAkadPose();
});
document.getElementById('btn-swap-pose')?.addEventListener('click', toggleHeroAkadPose);

// Vinyl Music Controls
document.getElementById('btn-vinyl-main')?.addEventListener('click', () => {
  void sound.toggleBgm();
});
document.getElementById('top-vinyl-toggle')?.addEventListener('click', () => {
  void sound.toggleBgm();
});

// FlipBook Controls & Quick Student Jump Tabs
document.getElementById('fb-prev')?.addEventListener('click', () => flipBookInstance?.prevPage());
document.getElementById('fb-next')?.addEventListener('click', () => flipBookInstance?.nextPage());

document.querySelectorAll<HTMLButtonElement>('#student-quick-tabs .sender-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const leaf = Number(tab.dataset.leaf ?? 0);
    flipBookInstance?.jumpToLeaf(leaf);
    document.querySelectorAll('#student-quick-tabs .sender-tab').forEach((t) => {
      t.classList.toggle('active', t === tab);
    });
  });
});

// ==================== SUMMIT BLESSINGS & SCRAPBOOK GALLERY ====================
function initSummitContent(): void {
  const leftEl = document.getElementById('blessing-left');
  const rightEl = document.getElementById('blessing-right');
  if (leftEl && rightEl) {
    SUMMIT_BLESSINGS.slice(0, 3).forEach((text) => {
      const div = document.createElement('div');
      div.className = 'blessing-note';
      div.textContent = text;
      leftEl.appendChild(div);
    });
    SUMMIT_BLESSINGS.slice(3, 6).forEach((text) => {
      const div = document.createElement('div');
      div.className = 'blessing-note';
      div.textContent = text;
      rightEl.appendChild(div);
    });
  }

  const track = document.getElementById('scrapbook-gallery-track');
  if (track) {
    SCRAPBOOK_PHOTOS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'clothesline-pol';
      btn.style.transform = `rotate(${item.rotation}deg)`;
      btn.innerHTML = `<img src="${item.src}" alt="${item.caption}" style="object-position: ${item.focalPoint};" loading="lazy" /><span>${item.tag}</span>`;
      btn.addEventListener('click', () => openLightbox(item.src, item.caption));
      track.appendChild(btn);
    });
  }

  document.getElementById('btn-celebrate')?.addEventListener('click', () => {
    sound.playSummitChime();
    world3D.triggerCelebrationBurst();
  });
}

// ==================== POLAROID LIGHTBOX ====================
function openLightbox(src: string, caption: string): void {
  sound.playTileSnap();
  lightboxImg.src = src;
  lightboxImg.alt = caption;
  lightboxCaption.textContent = caption;
  lightboxModal.hidden = false;
  gsap.fromTo(
    '.lightbox-polaroid',
    { scale: 0.86, rotate: -3, opacity: 0 },
    { scale: 1, rotate: 0, opacity: 1, duration: 0.35, ease: 'back.out(1.4)' },
  );
}

function closeLightbox(): void {
  lightboxModal.hidden = true;
}

document.getElementById('lightbox-close')?.addEventListener('click', closeLightbox);
document.getElementById('lightbox-backdrop')?.addEventListener('click', closeLightbox);

// Bind Home Floating Polaroids & Postage Stamps to Lightbox
document.querySelectorAll<HTMLElement>('[data-photo]').forEach((el) => {
  el.addEventListener('click', () => {
    const src = el.dataset.photo;
    const caption = el.dataset.caption ?? 'Kenangan Bu Yuli';
    if (src) openLightbox(src, caption);
  });
});

// Boot everything
initBackgroundRibbons();
initSummitContent();
world3D.setMode('lock');
