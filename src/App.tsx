import { useEffect, useRef, useState } from 'react';
import {
  Eye,
  ShieldAlert,
  Snowflake,
  Volume2,
  VolumeX,
  Check,
  ChevronLeft,
  ChevronRight,
  Skull,
  Upload,
} from 'lucide-react';
import { GrannyGameEngine } from './game/engine';
import type { CustomTextureSlot } from './game/textures';
import {
  DEFAULT_OPTIONS,
  DIFFICULTY_CONFIGS,
  ITEM_CATALOG,
  type Difficulty,
  type EscapeRoute,
  type GameOptions,
  type GameScreen,
  type GameTheme,
  type HudSnapshot,
  type JumpscareKind,
  type OrientationMode,
  type QualityPreset,
} from './game/types';
import { VirtualJoystick } from './components/VirtualJoystick';
import { JumpscareOverlay } from './components/JumpscareOverlay';
import {
  BagIcon,
  CameraViewfinderIcon,
  FlashlightIcon,
  InteractHandIcon,
  PauseBarsIcon,
  PepperSprayIcon,
  ReloadShellIcon,
  ShotgunIcon,
  SpeakerIcon,
  SprintIcon,
  StanceIcon,
  WrenchBoxIcon,
} from './components/GrannyHudIcons';

const OPTIONS_STORAGE_KEY = 'granny_underground_options_v1';

const DIFFICULTIES: Difficulty[] = ['Easy', 'Normal', 'Hard', 'Extreme', 'Impossible', 'Practice'];
const THEMES: GameTheme[] = ['Default', 'Bloody', 'Sewer', 'Dark Night'];
const QUALITIES: QualityPreset[] = ['Low', 'Medium', 'High', 'Ultra'];
const ORIENTATIONS: OrientationMode[] = ['Auto', 'Portrait', 'Landscape'];

function loadSavedOptions(): GameOptions {
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_OPTIONS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_OPTIONS;
    const merged: GameOptions = { ...DEFAULT_OPTIONS, ...parsed };
    if (!DIFFICULTIES.includes(merged.difficulty)) merged.difficulty = DEFAULT_OPTIONS.difficulty;
    if (!THEMES.includes(merged.theme)) merged.theme = DEFAULT_OPTIONS.theme;
    if (!QUALITIES.includes(merged.quality)) merged.quality = DEFAULT_OPTIONS.quality;
    if (!ORIENTATIONS.includes(merged.orientation)) merged.orientation = DEFAULT_OPTIONS.orientation;
    if (typeof merged.soundVolume !== 'number' || !Number.isFinite(merged.soundVolume)) {
      merged.soundVolume = DEFAULT_OPTIONS.soundVolume;
    }
    if (typeof merged.sensitivity !== 'number' || !Number.isFinite(merged.sensitivity)) {
      merged.sensitivity = DEFAULT_OPTIONS.sensitivity;
    }
    return merged;
  } catch {
    return DEFAULT_OPTIONS;
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GrannyGameEngine | null>(null);

  const [options, setOptions] = useState<GameOptions>(loadSavedOptions);
  const [screen, setScreen] = useState<GameScreen>('menu');
  const [muted, setMuted] = useState(false);
  const [showControlsHelp, setShowControlsHelp] = useState(false);
  const [showRoutes, setShowRoutes] = useState(false);
  const [hudMinimal, setHudMinimal] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < window.innerHeight : false,
  );

  const [hud, setHud] = useState<HudSnapshot>({
    day: 1,
    maxDays: 5,
    floorLabel: 'Floor 1 · Upper',
    zone: 'Master Bedroom',
    inventory: [],
    activeSlot: 0,
    shells: 6,
    maxShells: 6,
    reserveShells: 12,
    pepperUses: 3,
    flashlightOn: true,
    crouching: false,
    sprinting: false,
    hidingKind: 'none',
    grannyDistance: 12,
    grannyState: 'patrol',
    grannyIsSpider: false,
    grannyRespawnTimer: 0,
    grannyStunTimer: 0,
    graceTimer: 25,
    bossHits: 0,
    spiritRescued: false,
    interactPrompt: null,
    interactActionLabel: null,
    message: null,
    noteOpen: null,
    escapeProgress: {
      mainDoor: { key: false, cogwheel: false, code: false, extraLock: false },
      car: { battery: false, gas: false, key: false },
      boat: { key: false, fuse: false, valve: false },
      sewer: { valve: false, fuse: false },
      studyUnlocked: false,
      atticUnlocked: false,
      backyardUnlocked: false,
      tunnelUnlocked: false,
      bookshelfOpened: false,
      bossHits: 0,
      bossDefeated: false,
      spiritRescued: false,
    },
    threatLevel: 0,
    pointerLocked: false,
    isFrozenEffect: false,
    muted: false,
  });

  const [jumpscareData, setJumpscareData] = useState<{
    kind: JumpscareKind;
    nextDay: number;
    fatalGameOver: boolean;
  } | null>(null);

  const [escapeData, setEscapeData] = useState<{
    route: EscapeRoute;
    trueEnding: boolean;
    day: number;
  } | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let engine: GrannyGameEngine | null = null;
    try {
      engine = new GrannyGameEngine(el, options, {
        onHudUpdate: (snap) => setHud(snap),
        onJumpscare: (kind, nextDay, fatalGameOver) => {
          setJumpscareData({ kind, nextDay, fatalGameOver });
          setScreen('jumpscare');
        },
        onEscape: (route, trueEnding, day) => {
          setEscapeData({ route, trueEnding, day });
          setScreen('escaped');
        },
        onWakeupDone: () => {
          setScreen('playing');
        },
      });
      engineRef.current = engine;
      setEngineError(null);
    } catch (err) {
      console.error('Failed to initialize 3D engine:', err);
      setEngineError(err instanceof Error ? err.message : 'WebGL initialization failed.');
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && engine) {
        setScreen((prev) => {
          if (prev === 'playing') {
            engine?.setScreen('paused');
            return 'paused';
          }
          if (prev === 'paused') {
            engine?.setScreen('playing');
            return 'playing';
          }
          return prev;
        });
      }
    };
    const handleResize = () => {
      setIsPortrait(window.innerWidth < window.innerHeight);
    };
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      try {
        engine?.dispose();
      } catch {
        // ignore dispose errors
      }
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateOption = <K extends keyof GameOptions>(key: K, value: GameOptions[K]) => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiClick(320, 0.2);
    if (key === 'orientation') {
      const mode = value as OrientationMode;
      const so = window.screen?.orientation as ScreenOrientation & { lock?: (m: string) => Promise<void>; unlock?: () => void };
      try {
        if (mode === 'Auto') so?.unlock?.();
        else if (mode === 'Portrait') void so?.lock?.('portrait')?.catch?.(() => {});
        else if (mode === 'Landscape') void so?.lock?.('landscape')?.catch?.(() => {});
      } catch {
        // Browser may disallow orientation lock outside fullscreen/APK
      }
    }
    setOptions((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      engineRef.current?.applyOptions(next);
      return next;
    });
  };

  const toggleMute = () => {
    engineRef.current?.audio.unlock();
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.audio.setMuted(next);
      return next;
    });
  };

  const openOptions = () => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiClick(240, 0.28);
    setScreen('options');
    engineRef.current?.setScreen('options');
  };

  const startGame = () => {
    engineRef.current?.audio.unlock();
    engineRef.current?.audio.playUiClick(180, 0.35);
    setJumpscareData(null);
    setEscapeData(null);
    setShowControlsHelp(false);
    setScreen('wakeup');
    engineRef.current?.startNewGame();
  };

  const backToMenu = () => {
    engineRef.current?.audio.playUiClick(220, 0.25);
    setJumpscareData(null);
    setEscapeData(null);
    setShowControlsHelp(false);
    setScreen('menu');
    engineRef.current?.setScreen('menu');
  };

  const togglePause = () => {
    engineRef.current?.audio.playUiClick(260, 0.24);
    if (screen === 'playing') {
      setScreen('paused');
      engineRef.current?.setScreen('paused');
    } else if (screen === 'paused') {
      setScreen('playing');
      engineRef.current?.setScreen('playing');
    }
  };

  const diffCfg = DIFFICULTY_CONFIGS[options.difficulty] ?? DIFFICULTY_CONFIGS.Normal;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#070708] text-[#e8e3dc]">
      {/* Isolated WebGL 3D Scene Container */}
      <div ref={mountRef} className="absolute inset-0 z-0" />
      {engineError && (
        <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#070708] p-6 text-center">
          <h2 className="font-horror text-2xl font-bold tracking-[0.14em] text-[#f2ece4]">
            GRANNY — WEBGL UNAVAILABLE
          </h2>
          <p className="mt-2 max-w-sm text-xs text-[#d6cec3]/80">{engineError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 border border-white/25 bg-[#5e1714] px-5 py-2.5 text-xs font-bold tracking-[0.14em] text-[#f2ece4]"
          >
            RETRY LOAD
          </button>
        </div>
      )}

      {/* Atmospheric Film Grain + Mode-Scaled Vignette (Bright in Easy/Normal; No backdrop-blur over WebGL) */}
      <div className="absolute inset-0 z-10 film-grain-overlay animate-film-grain pointer-events-none" />
      <div
        className="absolute inset-0 z-10 horror-vignette pointer-events-none transition-opacity duration-300"
        style={{ opacity: screen === 'playing' ? diffCfg.vignetteOpacity : 0.72 }}
      />
      {screen === 'playing' && hud.threatLevel > 0.25 && (
        <div
          className="absolute inset-0 z-10 blood-vignette pointer-events-none transition-opacity duration-200"
          style={{ opacity: Math.min(0.75, (hud.threatLevel - 0.25) * 0.95) }}
        />
      )}

      {/* Hiding Peek View Overlays (Bed blanket gap / Almira wooden louver slats) */}
      {screen === 'playing' && hud.hidingKind === 'bed' && (
        <div className="fixed inset-0 z-15 pointer-events-none flex flex-col justify-between">
          <div className="w-full h-[30%] bg-gradient-to-b from-black via-black/95 to-black/15 border-b-4 border-[#2e1e15]" />
          <div className="w-full h-[18%] bg-gradient-to-t from-black via-black/85 to-transparent" />
        </div>
      )}
      {screen === 'playing' && hud.hidingKind === 'almira' && (
        <div className="fixed inset-0 z-15 pointer-events-none flex">
          <div className="w-[14%] h-full bg-[#120b07]" />
          <div className="flex-1 h-full flex flex-col justify-between py-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-full h-[10.5%] bg-[#1a100a] border-y border-black/80" />
            ))}
          </div>
          <div className="w-[14%] h-full bg-[#120b07]" />
        </div>
      )}

      {/* ================================================================
          1. MAIN MENU (Dual-Orientation: Landscape side-by-side / Portrait title top + Granny center + buttons bottom)
      ================================================================ */}
      {screen === 'menu' && (
        <div className="relative z-20 w-full h-full flex flex-col justify-between safe-pad p-5 sm:p-10 lg:p-14 pointer-events-none">
          <div
            className={`flex-1 flex ${
              isPortrait
                ? 'flex-col-reverse items-center justify-between gap-4'
                : 'flex-row items-stretch justify-between gap-6'
            }`}
          >
            {/* Menu Buttons (Left in Landscape, Bottom compact in Portrait) */}
            <div
              className={`pointer-events-auto flex flex-col justify-center gap-2.5 sm:gap-3.5 ${
                isPortrait ? 'w-full max-w-[290px] grid grid-cols-2 gap-2.5' : 'w-[220px] sm:w-[235px]'
              }`}
            >
              <button
                onClick={openOptions}
                className="w-full py-3 sm:py-3.5 px-4 sm:px-6 text-center sm:text-left font-horror text-lg sm:text-xl tracking-[0.14em] bg-[#141110]/85 hover:bg-[#5e1714]/90 text-[#f0eae1] border border-white/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                Play
              </button>
              <button
                onClick={openOptions}
                className="w-full py-2.5 sm:py-3 px-4 sm:px-6 text-center sm:text-left font-horror text-base sm:text-lg tracking-[0.12em] bg-[#141110]/80 hover:bg-white/15 text-[#dfd7cc] border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                Options
              </button>
              <button
                onClick={() => {
                  engineRef.current?.audio.unlock();
                  engineRef.current?.audio.playUiClick(240, 0.22);
                  setShowControlsHelp(true);
                }}
                className="w-full py-2.5 sm:py-3 px-4 sm:px-6 text-center sm:text-left font-horror text-base sm:text-lg tracking-[0.12em] bg-[#141110]/80 hover:bg-white/15 text-[#dfd7cc] border border-white/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                Controls
              </button>
              <button
                onClick={startGame}
                className="w-full py-2.5 sm:py-3 px-4 sm:px-6 text-center sm:text-left font-horror text-base sm:text-lg tracking-[0.12em] bg-[#141110]/80 hover:bg-[#4a1814]/85 text-[#c8bcb1] border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                Quick Start
              </button>
            </div>

            {/* Distressed Title (Right in Landscape, Top center in Portrait) */}
            <div
              className={`flex flex-col ${
                isPortrait
                  ? 'items-center justify-start text-center pt-2'
                  : 'items-end justify-center text-right max-w-md'
              }`}
            >
              <h1 className="font-horror font-black text-5xl sm:text-7xl lg:text-8xl leading-none text-[#f2ece4] distressed-title">
                GRANNY
              </h1>
              <p className="font-condensed text-base sm:text-2xl tracking-[0.26em] text-[#c7b3a8] mt-1.5 uppercase">
                Spirit of the Underground
              </p>
              <div className="mt-3 sm:mt-5 flex items-center gap-2 text-[11px] sm:text-xs text-[#b5a79b]">
                <span>{options.difficulty} Mode</span>
                <span aria-hidden="true">·</span>
                <span>4 Routes</span>
                <span aria-hidden="true">·</span>
                <span>{options.orientation}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] sm:text-xs text-[#9c9085] pointer-events-auto pt-2">
            <span className="truncate max-w-[65vw]">Portrait &amp; Landscape Ready · Touch &amp; Keyboard</span>
            <button
              onClick={toggleMute}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-black/60 border border-white/20 hover:bg-white/10 text-[#dfd7cc] cursor-pointer whitespace-nowrap"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{muted ? 'Off' : 'Sound'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Controls Quick Modal from Main Menu */}
      {showControlsHelp && (
        <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#110e0d] border border-white/25 p-6 flex flex-col gap-4">
            <h2 className="font-horror text-2xl tracking-wider text-[#f2ece4] border-b border-white/15 pb-2">
              Controls &amp; Escape Guide
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#cfc5ba]">
              <div>
                <p className="font-semibold text-[#f2ece4] mb-1">Desktop</p>
                <p>WASD / Arrows: Move</p>
                <p>Drag / Click to Lock: Look</p>
                <p>Left Click: Fire Shotgun</p>
                <p>R: Reload · Q: Pepper Spray</p>
                <p>E: Interact · F: Flashlight</p>
                <p>C: Crouch · Shift: Sprint</p>
                <p>G: Drop Item · Esc: Pause</p>
              </div>
              <div>
                <p className="font-semibold text-[#f2ece4] mb-1">Mobile Touch</p>
                <p>Left Stick: Walk &amp; Steer</p>
                <p>Drag Right Screen: Look</p>
                <p>Hand Icon: Pick up / Unlock</p>
                <p>Crosshair / Flame: Fire / Spray</p>
                <p>Light Icon: Flashlight</p>
                <p>Person Icon: Crouch / Stand</p>
              </div>
            </div>
            <div className="text-xs text-[#b5a79b] border-t border-white/15 pt-3 leading-relaxed">
              <strong className="text-[#e8e3dc]">Escape Routes:</strong> Main Door (Master Key + Cogwheel + Code 7419), Garage Car (Battery + CASOLINE + Car Key), Boat Dock (Boat Key + Fuse + Valve), or Sewer Tunnel (Valve + Fuse). Shoot Granny 3x underground to rescue the <span className="text-[#e5c158]">Spirit Urn</span> for the True Ending.
            </div>
            <button
              onClick={() => setShowControlsHelp(false)}
              className="self-end px-6 py-2 bg-[#7a1d19] hover:bg-[#962520] text-white text-sm font-semibold border border-white/25 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ================================================================
          2. OPTIONS / PLAY SETUP MENU (Exact Reference Layout)
      ================================================================ */}
      {screen === 'options' && (
        <div className="fixed inset-0 z-30 bg-black/76 flex flex-col justify-between safe-pad p-4 sm:p-8 lg:p-10 overflow-y-auto">
          {/* Top Row */}
          <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-3">
            <div>
              <h2 className="font-horror text-3xl sm:text-4xl tracking-wider text-[#f2ece4] underline decoration-white/40 underline-offset-8">
                Options
              </h2>
            </div>
            <div className="flex items-center gap-2 text-[#d6c9bf]">
              <Skull className="w-7 h-7 text-[#a82828]" />
              <span className="font-condensed text-sm tracking-widest uppercase hidden sm:inline">
                Play Setup
              </span>
            </div>
          </div>

          {/* Main 3-column Setup Area */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-auto py-5 max-w-5xl w-full mx-auto">
            {/* Left: Difficulty */}
            <div className="bg-[#120f0e]/92 border border-white/20 p-4 flex flex-col gap-2">
              <h3 className="font-condensed text-sm tracking-[0.18em] uppercase text-[#c8bcb1] mb-1">
                Difficulty
              </h3>
              {DIFFICULTIES.map((diff) => {
                const active = options.difficulty === diff;
                return (
                  <button
                    key={diff}
                    onClick={() => updateOption('difficulty', diff)}
                    className={`flex items-center justify-between px-3 py-2 text-sm border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#6e1c18]/85 border-white/60 text-white font-semibold'
                        : 'bg-black/45 border-white/15 text-[#c7bbb0] hover:bg-white/10'
                    }`}
                  >
                    <span>{diff}</span>
                    {active && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>

            {/* Center: Game Theme + 4 Checkboxes */}
            <div className="bg-[#120f0e]/92 border border-white/20 p-4 flex flex-col gap-4">
              <div>
                <h3 className="font-condensed text-sm tracking-[0.18em] uppercase text-[#c8bcb1] mb-2">
                  Game Theme
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {THEMES.map((th) => {
                    const active = options.theme === th;
                    return (
                      <button
                        key={th}
                        onClick={() => updateOption('theme', th)}
                        className={`px-3 py-2 text-xs sm:text-sm border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white/20 border-white/70 text-white font-semibold'
                            : 'bg-black/45 border-white/15 text-[#c7bbb0] hover:bg-white/10'
                        }`}
                      >
                        {th}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 border-t border-white/15 pt-3">
                {(
                  [
                    ['darker', 'Darker'],
                    ['extraLocks', 'Extra locks'],
                    ['lamp', 'Lamp'],
                    ['music', 'Music'],
                  ] as Array<[keyof GameOptions, string]>
                ).map(([key, label]) => {
                  const checked = Boolean(options[key]);
                  return (
                    <button
                      key={key}
                      onClick={() => updateOption(key, !checked as GameOptions[typeof key])}
                      className="flex items-center justify-between px-3 py-2 bg-black/40 border border-white/15 hover:bg-white/10 text-sm text-[#e5ddd4] cursor-pointer"
                    >
                      <span>{label}</span>
                      <span
                        className={`w-5 h-5 flex items-center justify-center border ${
                          checked ? 'bg-[#8c231e] border-white/80' : 'border-white/35 bg-black/60'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5 text-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Quality + Dynamic Description Box */}
            <div className="bg-[#120f0e]/92 border border-white/20 p-4 flex flex-col gap-4">
              <div>
                <h3 className="font-condensed text-sm tracking-[0.18em] uppercase text-[#c8bcb1] mb-2">
                  Quality
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {QUALITIES.map((q) => {
                    const active = options.quality === q;
                    return (
                      <button
                        key={q}
                        onClick={() => updateOption('quality', q)}
                        className={`flex items-center justify-between px-3 py-2 text-xs sm:text-sm border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-white/20 border-white/70 text-white font-semibold'
                            : 'bg-black/45 border-white/15 text-[#c7bbb0] hover:bg-white/10'
                        }`}
                      >
                        <span>{q}</span>
                        {active && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Screen Orientation Toggle (Auto / Portrait / Landscape) */}
              <div className="border-t border-white/15 pt-3">
                <h3 className="font-condensed text-xs tracking-[0.18em] uppercase text-[#c8bcb1] mb-2">
                  Screen Orientation
                </h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {ORIENTATIONS.map((ori) => {
                    const active = options.orientation === ori;
                    return (
                      <button
                        key={ori}
                        onClick={() => updateOption('orientation', ori)}
                        className={`px-2 py-1.5 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#7a1d19]/90 border-white/75 text-white font-semibold'
                            : 'bg-black/45 border-white/15 text-[#c7bbb0] hover:bg-white/10'
                        }`}
                      >
                        {ori}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Custom PBR Texture Loader */}
              <div className="border-t border-white/15 pt-3">
                <h3 className="font-condensed text-xs tracking-[0.18em] uppercase text-[#c8bcb1] mb-2 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Custom PBR Maps</span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['grannyFace', 'Face'],
                      ['grannyLimbsUv', 'UV1 Limbs'],
                      ['grannyFleshUv', 'UV2 Flesh'],
                      ['grannyDressUv', 'UV3 Dress'],
                      ['horrorPlaster', 'Wall'],
                      ['rustedCar', 'Car'],
                      ['skullAltar', 'Altar'],
                    ] as Array<[CustomTextureSlot, string]>
                  ).map(([slot, label]) => (
                    <label
                      key={slot}
                      className="px-2.5 py-1 bg-black/55 hover:bg-white/15 border border-white/25 text-[11px] text-[#e5ddd4] cursor-pointer"
                    >
                      {label}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = URL.createObjectURL(file);
                          engineRef.current?.applyCustomTexture(slot, url);
                          engineRef.current?.audio.playPickup();
                        }}
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Dynamic Mode Description Box */}
              <div className="mt-auto border-2 border-white/60 bg-black/75 p-4 flex flex-col gap-1.5">
                <p className="font-horror text-base text-white tracking-wider">
                  Difficulty: {diffCfg.label}
                </p>
                <p className="text-xs text-[#d6cbc0] leading-relaxed">{diffCfg.description}</p>
                <p className="text-xs text-[#d9a870] mt-1 font-medium">{diffCfg.bonusNote}</p>
              </div>
            </div>
          </div>

          {/* Bottom Bar: Back / Continue */}
          <div className="flex items-center justify-between border-t border-white/15 pt-4 max-w-5xl w-full mx-auto">
            <button
              onClick={backToMenu}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-[#141110]/90 hover:bg-white/15 border border-white/25 text-sm font-semibold tracking-wide cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <span className="text-xs text-[#8f8378] hidden sm:inline">
              Spider Granny spawns only in Underground Sewer &amp; Dock Exit
            </span>
            <button
              onClick={startGame}
              className="flex items-center gap-1.5 px-7 py-2.5 bg-[#7a1d19] hover:bg-[#962520] border border-white/45 text-sm font-semibold tracking-wider text-white cursor-pointer whitespace-nowrap"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================
          3. BED WAKE-UP CUTSCENE (Blinking Eyelids)
      ================================================================ */}
      {screen === 'wakeup' && (
        <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between overflow-hidden">
          <div className="w-full h-1/2 bg-black animate-eyelid-top" />
          <div className="w-full h-1/2 bg-black animate-eyelid-bottom" />
          <div className="fixed bottom-12 left-1/2 -translate-x-1/2 text-center">
            <p className="font-horror text-2xl tracking-[0.22em] text-[#efe8de]">
              DAY {hud.day}
            </p>
          </div>
        </div>
      )}

      {/* ================================================================
          4. IN-GAME MOBILE & DESKTOP HUD
      ================================================================ */}
      {screen === 'playing' && (
        <div className="fixed inset-0 z-20 pointer-events-none select-none">
          {/* Top-Left: Exact Granny Standing/Crouching Silhouette + Wrench Square + Minimal Inventory */}
          <div
            className="absolute flex flex-col gap-2 pointer-events-auto"
            style={{
              top: 'calc(14px + env(safe-area-inset-top))',
              left: 'calc(12px + env(safe-area-inset-left))',
            }}
          >
            <div className="flex items-start gap-4 sm:gap-7">
              <button
                onClick={() => engineRef.current?.toggleCrouch()}
                className={`p-1 bg-transparent border-0 cursor-pointer active:scale-95 transition-transform ${
                  hud.crouching ? 'opacity-100 scale-95' : 'opacity-95'
                }`}
                aria-label={hud.crouching ? 'Stand Up' : 'Crouch'}
                title="Toggle Crouch (C)"
              >
                <StanceIcon
                  crouching={hud.crouching}
                  className={isPortrait ? 'w-10 h-14' : 'w-12 h-16'}
                />
              </button>

              <button
                onClick={() => {
                  if (hud.interactPrompt) {
                    engineRef.current?.interact();
                  } else {
                    setShowRoutes((v) => !v);
                  }
                }}
                className={`p-0.5 bg-transparent border-0 cursor-pointer active:scale-95 transition-transform ${
                  hud.interactPrompt ? 'scale-110 animate-pulse' : 'opacity-95'
                }`}
                aria-label="Tools and Escape Routes"
                title="Use Tool / Routes"
              >
                <WrenchBoxIcon className={isPortrait ? 'w-11 h-11' : 'w-12 h-12'} />
              </button>

              {hud.isFrozenEffect && (
                <div className="flex items-center gap-1 px-2 py-1 bg-black/45 border border-white/45 text-xs text-white">
                  <Snowflake className="w-3.5 h-3.5" />
                  <span>{hud.grannyStunTimer}s</span>
                </div>
              )}
            </div>

            {!hudMinimal && (
              <>
                <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-white/90 font-mono-tech drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  <span>
                    D{hud.day}/{hud.maxDays}
                  </span>
                  <span className="text-white/50">·</span>
                  <span>{hud.floorLabel}</span>
                  {!isPortrait && (
                    <>
                      <span className="text-white/50">·</span>
                      <span className="truncate max-w-[140px]">{hud.zone}</span>
                    </>
                  )}
                </div>

                {/* Minimalist White-Border 4-Slot Quick Inventory */}
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2, 3].map((slot) => {
                    const itemId = hud.inventory[slot];
                    const meta = itemId ? ITEM_CATALOG[itemId] : null;
                    const active = hud.activeSlot === slot;
                    return (
                      <button
                        key={slot}
                        onClick={() => engineRef.current?.selectSlot(slot)}
                        className={`w-12 h-10 sm:w-14 sm:h-11 flex flex-col items-center justify-center border text-[9px] sm:text-[10px] leading-tight cursor-pointer transition-colors ${
                          active
                            ? 'bg-white/20 border-white text-white'
                            : 'bg-black/30 border-white/35 text-white/80'
                        }`}
                      >
                        {meta ? (
                          <span className="truncate max-w-[92%] font-medium drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                            {meta.shortLabel}
                          </span>
                        ) : (
                          <span className="text-white/30">{slot + 1}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Top-Right: Minimalist White Vector Controls (Routes Bag, Lock Aim, Mute, Pause) */}
          <div
            className="absolute flex items-center gap-1.5 pointer-events-auto"
            style={{
              top: 'calc(12px + env(safe-area-inset-top))',
              right: 'calc(12px + env(safe-area-inset-right))',
            }}
          >
            {!hudMinimal && (
              <button
                onClick={() => setShowRoutes((v) => !v)}
                className="p-2 bg-black/28 hover:bg-white/15 border border-white/45 rounded-full cursor-pointer"
                aria-label="Escape Routes Checklist"
                title="Escape Routes"
              >
                <BagIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}
            {!hudMinimal && !hud.pointerLocked && (
              <button
                onClick={() => engineRef.current?.requestPointerLock()}
                className="hidden md:flex items-center gap-1 px-2.5 py-2 bg-black/28 hover:bg-white/15 border border-white/45 rounded-full text-xs text-white cursor-pointer whitespace-nowrap"
                title="Lock mouse cursor for FPS aim"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lock Aim</span>
              </button>
            )}
            <button
              onClick={toggleMute}
              className="p-2 bg-black/28 hover:bg-white/15 border border-white/45 rounded-full cursor-pointer"
              aria-label="Toggle Sound"
            >
              <SpeakerIcon muted={muted} className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              onClick={togglePause}
              className="p-2 bg-black/28 hover:bg-white/15 border border-white/45 rounded-full cursor-pointer"
              aria-label="Pause Game"
            >
              <PauseBarsIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* Collapsible Escape Routes Checklist */}
          {showRoutes && (
            <div className="absolute top-16 right-3 w-60 bg-black/85 border border-white/45 p-3 text-xs flex flex-col gap-2 pointer-events-auto text-white">
              <div className="font-semibold border-b border-white/25 pb-1 tracking-wide">
                4 Escape Routes
              </div>
              <div className="text-white/85">
                <span className="text-white font-semibold">Main Door:</span>{' '}
                {hud.escapeProgress.mainDoor.key ? 'Key ✓' : 'Key'} ·{' '}
                {hud.escapeProgress.mainDoor.cogwheel ? 'Cog ✓' : 'Cog'} ·{' '}
                {hud.escapeProgress.mainDoor.code ? 'Code ✓' : 'Code'}
              </div>
              <div className="text-white/85">
                <span className="text-white font-semibold">Garage Car:</span>{' '}
                {hud.escapeProgress.car.battery ? 'Batt ✓' : 'Batt'} ·{' '}
                {hud.escapeProgress.car.gas ? 'Gas ✓' : 'Gas'} ·{' '}
                {hud.escapeProgress.car.key ? 'Key ✓' : 'Key'}
              </div>
              <div className="text-white/85">
                <span className="text-white font-semibold">Boat Dock:</span>{' '}
                {hud.escapeProgress.boat.key ? 'Key ✓' : 'Key'} ·{' '}
                {hud.escapeProgress.boat.fuse ? 'Fuse ✓' : 'Fuse'} ·{' '}
                {hud.escapeProgress.boat.valve ? 'Valve ✓' : 'Valve'}
              </div>
              <div className="text-white/85">
                <span className="text-white font-semibold">Sewer Tunnel:</span>{' '}
                {hud.escapeProgress.sewer.valve ? 'Valve ✓' : 'Valve'} ·{' '}
                {hud.escapeProgress.sewer.fuse ? 'Fuse ✓' : 'Fuse'}
              </div>
              <div className="border-t border-white/25 pt-1.5 text-white/85 flex flex-col gap-0.5">
                <div>
                  Study: {hud.escapeProgress.studyUnlocked ? 'Open ✓' : 'Locked'} · Attic:{' '}
                  {hud.escapeProgress.atticUnlocked ? 'Open ✓' : 'Locked'}
                </div>
                <div>
                  Backyard: {hud.escapeProgress.backyardUnlocked ? 'Open ✓' : 'Power Off'} · Tunnel:{' '}
                  {hud.escapeProgress.tunnelUnlocked ? 'Open ✓' : 'Seal Active'}
                </div>
                <div className="text-white font-semibold mt-0.5">
                  Spirit Urn: {hud.spiritRescued ? 'RESCUED (True Ending!)' : `Boss ${hud.bossHits}/3`}
                </div>
              </div>
            </div>
          )}

          {/* Center White Ring Reticle + Dot (turns red & scales on interact lock-on) */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2 pointer-events-none">
            <div
              className={`rounded-full flex items-center justify-center transition-transform duration-150 ${
                hud.interactPrompt
                  ? 'w-6 h-6 border-2 border-[#ff3b30] shadow-[0_0_0_1px_rgba(0,0,0,0.85)] scale-115'
                  : 'w-5 h-5 border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.85)]'
              }`}
            >
              <span
                className={`rounded-full ${
                  hud.interactPrompt ? 'w-1.5 h-1.5 bg-[#ff3b30]' : 'w-1 h-1 bg-white'
                }`}
              />
            </div>
            {hud.interactPrompt && (
              <div className="px-2.5 py-0.5 bg-black/72 border border-white/35 text-[11px] sm:text-xs text-white whitespace-nowrap drop-shadow">
                {hud.interactActionLabel}: {hud.interactPrompt}
              </div>
            )}
          </div>

          {/* Feedback Message Banner */}
          {hud.message && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 px-3.5 py-1 bg-black/78 border border-white/35 text-xs sm:text-sm text-white max-w-[90vw] text-center">
              {hud.message}
            </div>
          )}

          {/* Respawn / Grace / Hiding / Noise / Spider Warning */}
          {(hud.grannyState === 'respawning' ||
            hud.grannyIsSpider ||
            hud.graceTimer > 0 ||
            hud.hidingKind !== 'none' ||
            hud.grannyState === 'investigate') && (
            <div className="fixed bottom-28 sm:bottom-24 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/68 border border-white/30 text-[11px] sm:text-xs text-white flex items-center gap-1.5 whitespace-nowrap">
              <ShieldAlert className="w-3.5 h-3.5" />
              {hud.hidingKind === 'bed' ? (
                <span>Hidden under Bed · Tap Hand to exit</span>
              ) : hud.hidingKind === 'almira' ? (
                <span>Hidden inside Almira · Stay quiet</span>
              ) : hud.graceTimer > 0 ? (
                <span>Granny in Kitchen · {hud.graceTimer}s head start</span>
              ) : hud.grannyState === 'respawning' ? (
                <span>Granny returns in {hud.grannyRespawnTimer}s</span>
              ) : hud.grannyState === 'investigate' ? (
                <span>Granny heard a noise nearby...</span>
              ) : (
                <span>Spider Granny active in Underground</span>
              )}
            </div>
          )}

          {/* Exact Large Pure-White Solid Open Hand Icon (Middle-Right, NO Circle Box!) */}
          <button
            onClick={() => engineRef.current?.interact()}
            className={`fixed pointer-events-auto bg-transparent border-0 p-1 cursor-pointer active:scale-95 transition-transform ${
              hud.interactPrompt ? 'scale-110 animate-pulse' : 'opacity-95'
            }`}
            style={{
              right:
                options.joystickSide === 'left'
                  ? 'calc(14px + env(safe-area-inset-right))'
                  : undefined,
              left:
                options.joystickSide === 'right'
                  ? 'calc(14px + env(safe-area-inset-left))'
                  : undefined,
              top: isPortrait ? '38%' : '30%',
            }}
            aria-label="Interact"
            title="Interact (E)"
          >
            <InteractHandIcon
              className={isPortrait ? 'w-[86px] h-[86px]' : 'w-[108px] h-[108px]'}
            />
          </button>

          {/* Exact Bottom-Center "Drop" Pure-White Text (ONLY visible when holding an item!) */}
          {Boolean(hud.inventory[hud.activeSlot]) && (
            <button
              onClick={() => engineRef.current?.dropActiveItem()}
              className="fixed left-1/2 -translate-x-1/2 pointer-events-auto bg-transparent border-0 cursor-pointer active:scale-95 transition-transform text-white font-light tracking-[0.1em] text-2xl sm:text-4xl"
              style={{
                bottom: 'calc(18px + env(safe-area-inset-bottom))',
                textShadow: '0 2px 6px rgba(0,0,0,0.92), 0 0 2px rgba(0,0,0,0.98)',
              }}
              aria-label="Drop Active Item"
              title="Drop Item (G)"
            >
              D<span className="text-[0.78em] tracking-[0.14em]">ROP</span>
            </button>
          )}

          {/* Mobile Virtual Joystick (Exact Solid White Inner Circle + White Outer Border) */}
          <div className="pointer-events-auto">
            <VirtualJoystick
              side={options.joystickSide}
              size={isPortrait ? Math.min(options.joystickSize, 108) : options.joystickSize}
              opacity={options.joystickOpacity}
              onChange={(x, y) => engineRef.current?.setJoystick(x, y)}
            />
          </div>

          {/* Bottom-Left Corner Camera / Viewfinder Icon (toggles clean minimal peek HUD) */}
          <button
            onClick={() => setHudMinimal((v) => !v)}
            className="fixed z-30 pointer-events-auto p-1 bg-transparent border-0 cursor-pointer active:scale-95 transition-transform opacity-95"
            style={{
              bottom: 'calc(4px + env(safe-area-inset-bottom))',
              left:
                options.joystickSide === 'left'
                  ? 'calc(4px + env(safe-area-inset-left))'
                  : undefined,
              right:
                options.joystickSide === 'right'
                  ? 'calc(4px + env(safe-area-inset-right))'
                  : undefined,
            }}
            aria-label="Toggle Minimal HUD"
            title="Toggle Clean Camera HUD"
          >
            <CameraViewfinderIcon className={isPortrait ? 'w-7 h-7' : 'w-8 h-8'} />
          </button>

          {/* Bottom-Right Secondary White Vector Action Buttons (hidden in clean camera mode) */}
          {!hudMinimal && (
            <div
              className={`fixed flex flex-col items-end pointer-events-auto ${
                isPortrait ? 'gap-1.5' : 'gap-2'
              }`}
              style={{
                bottom: 'calc(18px + env(safe-area-inset-bottom))',
                right:
                  options.joystickSide === 'left'
                    ? 'calc(14px + env(safe-area-inset-right))'
                    : undefined,
                left:
                  options.joystickSide === 'right'
                    ? 'calc(14px + env(safe-area-inset-left))'
                    : undefined,
              }}
            >
              <div className="text-[10px] sm:text-[11px] font-mono-tech text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                {hud.shells}/{hud.maxShells} ({hud.reserveShells}) · S:{hud.pepperUses}
              </div>

              <div className={`flex items-center ${isPortrait ? 'gap-1.5' : 'gap-2'}`}>
                <button
                  onClick={() => engineRef.current?.toggleFlashlight()}
                  className={`${
                    isPortrait ? 'w-9 h-9' : 'w-11 h-11'
                  } rounded-full flex items-center justify-center border cursor-pointer ${
                    hud.flashlightOn
                      ? 'bg-white/25 border-white'
                      : 'bg-black/28 border-white/45'
                  }`}
                  aria-label="Flashlight"
                  title="Flashlight (F)"
                >
                  <FlashlightIcon on={hud.flashlightOn} className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  onClick={() => engineRef.current?.reloadShotgun()}
                  className={`${
                    isPortrait ? 'w-9 h-9' : 'w-11 h-11'
                  } rounded-full flex items-center justify-center bg-black/28 hover:bg-white/15 border border-white/45 cursor-pointer`}
                  aria-label="Reload Shotgun"
                  title="Reload (R)"
                >
                  <ReloadShellIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  onClick={() => engineRef.current?.usePepperSpray()}
                  className={`${
                    isPortrait ? 'w-9 h-9' : 'w-11 h-11'
                  } rounded-full flex items-center justify-center bg-black/28 hover:bg-white/15 border border-white/45 cursor-pointer`}
                  aria-label="Use Pepper Spray"
                  title="Pepper Spray (Q)"
                >
                  <PepperSprayIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              <div className={`flex items-center ${isPortrait ? 'gap-1.5' : 'gap-2'}`}>
                <button
                  onPointerDown={() => engineRef.current?.setSprinting(true)}
                  onPointerUp={() => engineRef.current?.setSprinting(false)}
                  onPointerCancel={() => engineRef.current?.setSprinting(false)}
                  className={`${
                    isPortrait ? 'w-11 h-11' : 'w-12 h-12'
                  } rounded-full flex items-center justify-center border cursor-pointer ${
                    hud.sprinting
                      ? 'bg-white/28 border-white'
                      : 'bg-black/28 border-white/45'
                  }`}
                  aria-label="Sprint"
                  title="Hold to Sprint (Shift)"
                >
                  <SprintIcon className="w-5 h-5" />
                </button>
                <button
                  onClick={() => engineRef.current?.fireShotgun()}
                  className={`${
                    isPortrait ? 'w-12 h-12' : 'w-14 h-14'
                  } rounded-full flex flex-col items-center justify-center bg-black/32 hover:bg-white/20 border-2 border-white text-white cursor-pointer`}
                  aria-label="Fire Shotgun"
                  title="Fire Shotgun"
                >
                  <ShotgunIcon className={isPortrait ? 'w-6 h-6' : 'w-7 h-7'} />
                </button>
              </div>
            </div>
          )}

          {/* Note Reader Overlay */}
          {hud.noteOpen && (
            <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4 pointer-events-auto">
              <div className="w-full max-w-md bg-[#d8c8a8] text-[#1f1712] border-4 border-[#5e4730] p-6 shadow-2xl flex flex-col gap-3">
                <h3 className="font-horror text-xl font-bold">{hud.noteOpen.name}</h3>
                <p className="text-sm leading-relaxed font-medium">{hud.noteOpen.description}</p>
                <button
                  onClick={() => engineRef.current?.closeNote()}
                  className="self-end mt-2 px-5 py-2 bg-[#3d2b1f] text-[#f5efe6] text-xs font-semibold tracking-wider cursor-pointer"
                >
                  Put Away (E)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================
          5. PAUSE / SETTINGS MENU (Same Dark Grunge Theme)
      ================================================================ */}
      {screen === 'paused' && (
        <div className="fixed inset-0 z-40 bg-black/82 flex items-center justify-center p-4 safe-pad">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#120f0e] border border-white/25 p-5 sm:p-6 flex flex-col gap-4">
            <h2 className="font-horror text-3xl tracking-widest text-[#f2ece4] border-b border-white/15 pb-2">
              Paused
            </h2>

            <div className="flex flex-col gap-3 text-sm text-[#d6cbc0]">
              <div className="flex items-center justify-between gap-2">
                <span>Orientation</span>
                <div className="flex gap-1">
                  {ORIENTATIONS.map((ori) => (
                    <button
                      key={ori}
                      onClick={() => updateOption('orientation', ori)}
                      className={`px-2.5 py-1 border text-xs cursor-pointer ${
                        options.orientation === ori
                          ? 'bg-[#7a1d19] border-white/70 text-white'
                          : 'bg-black/50 border-white/20 text-[#cfc5ba]'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>Joystick Side</span>
                <div className="flex gap-1.5">
                  {(['left', 'right'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => updateOption('joystickSide', s)}
                      className={`px-3 py-1 border text-xs capitalize cursor-pointer ${
                        options.joystickSide === s
                          ? 'bg-[#7a1d19] border-white/70 text-white'
                          : 'bg-black/50 border-white/20 text-[#cfc5ba]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span>Joystick Size</span>
                  <span>{options.joystickSize}px</span>
                </div>
                <input
                  type="range"
                  min={90}
                  max={160}
                  value={options.joystickSize}
                  onChange={(e) => updateOption('joystickSize', Number(e.target.value))}
                  className="accent-[#a82828]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span>Look Sensitivity</span>
                  <span>{options.sensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.2}
                  step={0.1}
                  value={options.sensitivity}
                  onChange={(e) => updateOption('sensitivity', Number(e.target.value))}
                  className="accent-[#a82828]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span>Master Volume</span>
                  <span>{Math.round(options.soundVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={options.soundVolume}
                  onChange={(e) => updateOption('soundVolume', Number(e.target.value))}
                  className="accent-[#a82828]"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-white/15">
              <button
                onClick={togglePause}
                className="w-full py-2.5 bg-[#7a1d19] hover:bg-[#962520] text-white font-semibold tracking-wider border border-white/35 cursor-pointer"
              >
                Resume Game
              </button>
              <button
                onClick={startGame}
                className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-[#f0eae1] border border-white/20 cursor-pointer"
              >
                Restart Day 1
              </button>
              <button
                onClick={backToMenu}
                className="w-full py-2 bg-black/50 hover:bg-white/10 text-[#c9beb4] border border-white/15 cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          6. JUMPSCARE OVERLAY
      ================================================================ */}
      {screen === 'jumpscare' && jumpscareData && (
        <JumpscareOverlay
          kind={jumpscareData.kind}
          nextDay={jumpscareData.nextDay}
          fatalGameOver={jumpscareData.fatalGameOver}
          onContinue={() => {
            setJumpscareData(null);
            setScreen('wakeup');
            engineRef.current?.continueNextDay();
          }}
          onMenu={backToMenu}
        />
      )}

      {/* ================================================================
          7. ESCAPE / TRUE ENDING SCREEN
      ================================================================ */}
      {screen === 'escaped' && escapeData && (
        <div className="fixed inset-0 z-50 bg-[#070a09]/94 flex flex-col items-center justify-center p-6 text-center gap-4">
          <p className="text-xs font-condensed tracking-[0.28em] uppercase text-[#c9b785]">
            {escapeData.trueEnding ? 'True Ending Unlocked' : 'Standard Ending'}
          </p>
          <h2 className="font-horror text-4xl sm:text-6xl tracking-widest text-[#f5efe6]">
            {escapeData.trueEnding ? 'SPIRIT FREED' : 'YOU ESCAPED'}
          </h2>
          <p className="text-sm sm:text-base text-[#cfc7bd] max-w-md leading-relaxed">
            You escaped via the <strong className="text-white">{escapeData.route}</strong> on Day{' '}
            {escapeData.day}.{' '}
            {escapeData.trueEnding
              ? 'With the Brass Spirit Urn safe in your hands, Granny’s curse fades into the underground mist forever.'
              : 'You survived the house—but deep beneath the skull altar, her spirit still waits.'}
          </p>
          <div className="flex items-center gap-3 mt-3">
            <button
              onClick={startGame}
              className="px-7 py-3 bg-[#7a1d19] hover:bg-[#962520] text-white font-semibold tracking-wider border border-white/35 cursor-pointer"
            >
              Play Again
            </button>
            <button
              onClick={backToMenu}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 text-[#f0eae1] border border-white/25 cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
