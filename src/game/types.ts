export type GameScreen = 'menu' | 'options' | 'wakeup' | 'playing' | 'paused' | 'jumpscare' | 'escaped';

export type Difficulty = 'Easy' | 'Normal' | 'Hard' | 'Extreme' | 'Impossible' | 'Practice';

export type GameTheme = 'Default' | 'Bloody' | 'Sewer' | 'Dark Night';

export type QualityPreset = 'Low' | 'Medium' | 'High' | 'Ultra';

export type OrientationMode = 'Auto' | 'Portrait' | 'Landscape';

export type EscapeRoute = 'Main Door' | 'Car' | 'Boat' | 'Sewer Tunnel';

export type JumpscareKind = 'eye' | 'teeth' | 'spider' | 'bat' | 'door_grab';

export type SurfaceType = 'wood' | 'tile' | 'concrete' | 'metal' | 'dirt' | 'water' | 'dock';

export type RoomZone =
  | 'Entrance Hall'
  | 'Living Room'
  | 'Kitchen & Pantry'
  | 'Pantry'
  | 'Garage'
  | 'Master Bedroom'
  | 'Bathroom'
  | 'Study & Library'
  | 'Attic Loft'
  | 'Attic Storage'
  | 'Attic Vents'
  | 'Attic Code Room'
  | 'Boiler Room'
  | 'Sewer Tunnel'
  | 'Underground Exit'
  | 'Ritual Altar'
  | 'Backyard & Dock';

export type HidingKind = 'none' | 'bed' | 'almira';

export type ItemId =
  | 'flashlight'
  | 'shotgun'
  | 'pepper_spray'
  | 'key_study'
  | 'attic_key'
  | 'master_key'
  | 'cogwheel'
  | 'padlock_code'
  | 'car_battery'
  | 'gas_can'
  | 'car_key'
  | 'fuse'
  | 'sewer_valve'
  | 'boat_key'
  | 'bird_seed'
  | 'spirit_urn'
  | 'note_blood'
  | 'note_code';

export interface ItemMeta {
  id: ItemId;
  name: string;
  shortLabel: string;
  description: string;
  routeHint: string;
  color: string;
  isWeapon?: boolean;
  isNote?: boolean;
}

export const ITEM_CATALOG: Record<ItemId, ItemMeta> = {
  flashlight: {
    id: 'flashlight',
    name: 'Flashlight',
    shortLabel: 'Light',
    description: 'Flickering heavy-duty beam for dark halls and tunnels.',
    routeHint: 'Tool',
    color: '#d8b46a',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Shotgun',
    shortLabel: 'Shotgun',
    description: '6-shell pump shotgun. Stuns Granny or weakens the Boss.',
    routeHint: 'Weapon',
    color: '#b84a39',
    isWeapon: true,
  },
  pepper_spray: {
    id: 'pepper_spray',
    name: 'Pepper Spray',
    shortLabel: 'Spray',
    description: 'Blinds and cough-stuns Granny at close range.',
    routeHint: 'Defense',
    color: '#d9a422',
    isWeapon: true,
  },
  key_study: {
    id: 'key_study',
    name: 'Study Key',
    shortLabel: 'Study Key',
    description: 'Unlocks the antique Study & Library door on Floor 1.',
    routeHint: 'Puzzle',
    color: '#c9a66b',
  },
  attic_key: {
    id: 'attic_key',
    name: 'Attic Key',
    shortLabel: 'Attic Key',
    description: 'Unlocks the locked Floor 2 Attic stairwell door.',
    routeHint: 'Floor 2',
    color: '#b8a07a',
  },
  master_key: {
    id: 'master_key',
    name: 'Master Key',
    shortLabel: 'Master Key',
    description: 'Opens the heavy front bolt of the Main Exit Door.',
    routeHint: 'Main Door',
    color: '#e5c158',
  },
  cogwheel: {
    id: 'cogwheel',
    name: 'Rusty Cogwheel',
    shortLabel: 'Cogwheel',
    description: 'Fits the Main Exit Door winch mechanism.',
    routeHint: 'Main Door',
    color: '#9c7853',
  },
  padlock_code: {
    id: 'padlock_code',
    name: 'Padlock Code (7419)',
    shortLabel: 'Code 7419',
    description: 'Unlocks the Main Door keypad lock.',
    routeHint: 'Main Door',
    color: '#d6c5a3',
    isNote: true,
  },
  car_battery: {
    id: 'car_battery',
    name: 'Car Battery',
    shortLabel: 'Battery',
    description: 'Heavy brass-terminal battery for the Garage sedan.',
    routeHint: 'Car',
    color: '#c59d43',
  },
  gas_can: {
    id: 'gas_can',
    name: 'CASOLINE Can',
    shortLabel: 'Gas Can',
    description: 'Fuel can labeled CASOLINE for the sedan tank.',
    routeHint: 'Car',
    color: '#a82828',
  },
  car_key: {
    id: 'car_key',
    name: 'Car Key',
    shortLabel: 'Car Key',
    description: 'Starts the rusted Garage sedan ignition.',
    routeHint: 'Car',
    color: '#8894a1',
  },
  fuse: {
    id: 'fuse',
    name: 'High-Voltage Fuse',
    shortLabel: 'Fuse',
    description: 'Powers the Boiler Room panel and Boat Dock lift.',
    routeHint: 'Boat / Power',
    color: '#c7a44a',
  },
  sewer_valve: {
    id: 'sewer_valve',
    name: 'Sewer Valve Wheel',
    shortLabel: 'Valve',
    description: 'Red cast-iron wheel that opens the Sewer grate & Boat fuel.',
    routeHint: 'Sewer / Boat',
    color: '#9e3832',
  },
  boat_key: {
    id: 'boat_key',
    name: 'Boat Key',
    shortLabel: 'Boat Key',
    description: 'Starts the river motorboat at the Backyard Dock.',
    routeHint: 'Boat',
    color: '#7da2a9',
  },
  bird_seed: {
    id: 'bird_seed',
    name: 'Bird Seed',
    shortLabel: 'Seeds',
    description: 'Distracts the crow or lures Granny with noise.',
    routeHint: 'Lure',
    color: '#a6986c',
  },
  spirit_urn: {
    id: 'spirit_urn',
    name: 'Spirit Urn',
    shortLabel: 'Spirit Urn',
    description: 'Cursed brass urn holding Granny’s trapped spirit. Escape with it for the True Ending!',
    routeHint: 'True Ending',
    color: '#d4af37',
  },
  note_blood: {
    id: 'note_blood',
    name: 'Bloody Letter',
    shortLabel: 'Letter',
    description:
      '"Trapped across 4 floors. Find the Study Key in Kitchen -> pull the antique book to reveal the Attic Key, Cogwheel & Fuse -> break Attic planks for Boat Key & Battery -> restore Boiler power to unlock Backyard & Sewer Grate -> stun the Boss 3x at the Skull Altar to free her Spirit Urn."',
    routeHint: 'Lore',
    color: '#c48e82',
    isNote: true,
  },
  note_code: {
    id: 'note_code',
    name: 'Tan Code Note',
    shortLabel: 'Code Note',
    description: '"MAIN DOOR CODE: 7 - 4 - 1 - 9. Combine with Study Master Key & Cogwheel."',
    routeHint: 'Clue',
    color: '#d6c199',
    isNote: true,
  },
};

export interface DifficultyConfig {
  label: Difficulty;
  description: string;
  bonusNote: string;
  grannySpeed: number;
  respawnSeconds: number;
  detectRange: number;
  fovDeg: number;
  hasGranny: boolean;
  darknessScale: number;
  maxDays: number;
  flashlightIntensity: number;
  flashlightAngle: number;
  hemiIntensity: number;
  dirIntensity: number;
  playerFillIntensity: number;
  exposure: number;
  fogScale: number;
  vignetteOpacity: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  Easy: {
    label: 'Easy',
    description: 'Bright visibility, slow Granny (1.3 m/s), Kitchen spawn with 25s head start.',
    bonusNote: '*Opportunity to get a bonus day. Respawn timer: 80s.',
    grannySpeed: 1.3,
    respawnSeconds: 80,
    detectRange: 8.5,
    fovDeg: 72,
    hasGranny: true,
    darknessScale: 0.55,
    maxDays: 5,
    flashlightIntensity: 9.8,
    flashlightAngle: Math.PI * 0.34,
    hemiIntensity: 1.45,
    dirIntensity: 1.15,
    playerFillIntensity: 1.6,
    exposure: 1.55,
    fogScale: 0.44,
    vignetteOpacity: 0.32,
  },
  Normal: {
    label: 'Normal',
    description: 'Clear room visibility, balanced pace (1.8 m/s), Kitchen spawn with 25s head start.',
    bonusNote: '*Opportunity to get a bonus day. Respawn timer: 60s.',
    grannySpeed: 1.8,
    respawnSeconds: 60,
    detectRange: 10.0,
    fovDeg: 78,
    hasGranny: true,
    darknessScale: 0.7,
    maxDays: 5,
    flashlightIntensity: 8.2,
    flashlightAngle: Math.PI * 0.31,
    hemiIntensity: 1.18,
    dirIntensity: 0.96,
    playerFillIntensity: 1.1,
    exposure: 1.42,
    fogScale: 0.58,
    vignetteOpacity: 0.46,
  },
  Hard: {
    label: 'Hard',
    description: 'Darker shadows, sharper Granny (2.3 m/s) who reacts quickly to noise.',
    bonusNote: '*Extra locks recommended. Respawn timer: 50s.',
    grannySpeed: 2.3,
    respawnSeconds: 50,
    detectRange: 11.2,
    fovDeg: 84,
    hasGranny: true,
    darknessScale: 1.12,
    maxDays: 5,
    flashlightIntensity: 5.8,
    flashlightAngle: Math.PI * 0.25,
    hemiIntensity: 0.62,
    dirIntensity: 0.68,
    playerFillIntensity: 0.42,
    exposure: 1.14,
    fogScale: 0.98,
    vignetteOpacity: 0.78,
  },
  Extreme: {
    label: 'Extreme',
    description: 'Relentless pursuit (2.8 m/s) with deep shadows and wide sight cone.',
    bonusNote: '*Nightmare darkness and swift ambush. Respawn timer: 30s.',
    grannySpeed: 2.8,
    respawnSeconds: 30,
    detectRange: 12.0,
    fovDeg: 88,
    hasGranny: true,
    darknessScale: 1.3,
    maxDays: 5,
    flashlightIntensity: 5.2,
    flashlightAngle: Math.PI * 0.23,
    hemiIntensity: 0.48,
    dirIntensity: 0.56,
    playerFillIntensity: 0.28,
    exposure: 1.04,
    fogScale: 1.12,
    vignetteOpacity: 0.88,
  },
  Impossible: {
    label: 'Impossible',
    description: 'Terrifying speed (3.4 m/s) and 5-second respawn. Stay hidden and silent.',
    bonusNote: '*Granny returns in 5 seconds after stun.',
    grannySpeed: 3.4,
    respawnSeconds: 5,
    detectRange: 12.5,
    fovDeg: 92,
    hasGranny: true,
    darknessScale: 1.42,
    maxDays: 5,
    flashlightIntensity: 4.8,
    flashlightAngle: Math.PI * 0.22,
    hemiIntensity: 0.42,
    dirIntensity: 0.48,
    playerFillIntensity: 0.22,
    exposure: 0.98,
    fogScale: 1.24,
    vignetteOpacity: 0.94,
  },
  Practice: {
    label: 'Practice',
    description: 'Bright exploration of all 4 floors, underground, and dock with no Granny.',
    bonusNote: '*No enemy threat. Ideal for learning all 4 escape routes.',
    grannySpeed: 0,
    respawnSeconds: 999,
    detectRange: 0,
    fovDeg: 0,
    hasGranny: false,
    darknessScale: 0.48,
    maxDays: 99,
    flashlightIntensity: 10.0,
    flashlightAngle: Math.PI * 0.35,
    hemiIntensity: 1.55,
    dirIntensity: 1.25,
    playerFillIntensity: 1.75,
    exposure: 1.6,
    fogScale: 0.38,
    vignetteOpacity: 0.25,
  },
};

export interface GameOptions {
  difficulty: Difficulty;
  theme: GameTheme;
  quality: QualityPreset;
  orientation: OrientationMode;
  darker: boolean;
  extraLocks: boolean;
  lamp: boolean;
  music: boolean;
  joystickSide: 'left' | 'right';
  joystickSize: number;
  joystickOpacity: number;
  sensitivity: number;
  soundVolume: number;
}

export const DEFAULT_OPTIONS: GameOptions = {
  difficulty: 'Normal',
  theme: 'Default',
  quality: 'High',
  orientation: 'Auto',
  darker: false,
  extraLocks: false,
  lamp: true,
  music: true,
  joystickSide: 'left',
  joystickSize: 120,
  joystickOpacity: 0.72,
  sensitivity: 1.0,
  soundVolume: 0.85,
};

export interface EscapeProgress {
  mainDoor: { key: boolean; cogwheel: boolean; code: boolean; extraLock: boolean };
  car: { battery: boolean; gas: boolean; key: boolean };
  boat: { key: boolean; fuse: boolean; valve: boolean };
  sewer: { valve: boolean; fuse: boolean };
  studyUnlocked: boolean;
  atticUnlocked: boolean;
  backyardUnlocked: boolean;
  tunnelUnlocked: boolean;
  bookshelfOpened: boolean;
  bossHits: number;
  bossDefeated: boolean;
  spiritRescued: boolean;
}

export interface HudSnapshot {
  day: number;
  maxDays: number;
  floorLabel: string;
  zone: RoomZone;
  inventory: ItemId[];
  activeSlot: number;
  shells: number;
  maxShells: number;
  reserveShells: number;
  pepperUses: number;
  flashlightOn: boolean;
  crouching: boolean;
  sprinting: boolean;
  hidingKind: HidingKind;
  grannyDistance: number;
  grannyState: 'patrol' | 'investigate' | 'chase' | 'stunned' | 'respawning' | 'disabled';
  grannyIsSpider: boolean;
  grannyRespawnTimer: number;
  grannyStunTimer: number;
  graceTimer: number;
  bossHits: number;
  spiritRescued: boolean;
  interactPrompt: string | null;
  interactActionLabel: string | null;
  message: string | null;
  noteOpen: ItemMeta | null;
  escapeProgress: EscapeProgress;
  threatLevel: number;
  pointerLocked: boolean;
  isFrozenEffect: boolean;
  muted: boolean;
}
