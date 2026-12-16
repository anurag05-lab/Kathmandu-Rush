export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type MenuScreen = 'home' | 'characters' | 'shop';

export type CharacterId = 'student' | 'dhaka' | 'daura' | 'trekker';
export type HoverboardId = 'changa' | 'mini_tempo';
export type ZoneId = 'thamel' | 'tihar' | 'himalaya';
export type PowerupUpgradeId = 'chiya' | 'magnet' | 'momo' | 'hoverboard';

export type ObstacleType =
  | 'tempo_moving'
  | 'tempo_parked'
  | 'scooter'
  | 'pushcart'
  | 'roadwork'
  | 'prayer_wire';

export type CollectibleType =
  | 'rupee'
  | 'momo'
  | 'changa_token'
  | 'chiya_boost'
  | 'prayer_magnet';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  subtitle: string;
  description: string;
  costRupees: number;
  costChanga: number;
  primaryColor: string;
  accentColor: string;
  hatStyle: 'none' | 'dhaka_topi' | 'beanie';
  outfitStyle: 'hoodie' | 'kurta' | 'daura' | 'parka';
}

export interface HoverboardSpec {
  id: HoverboardId;
  name: string;
  subtitle: string;
  description: string;
  costRupees: number;
  costChanga: number;
  accentColor: string;
}

export interface ZoneSpec {
  id: ZoneId;
  name: string;
  subtitle: string;
  description: string;
  costRupees: number;
  costChanga: number;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  roadTintHex: number;
  accentHex: string;
}

export interface PowerupUpgradeSpec {
  id: PowerupUpgradeId;
  name: string;
  subtitle: string;
  description: string;
  baseDuration: number;
  bonusPerLevel: number;
  maxLevel: number;
  baseCostRupees: number;
}

export interface PowerupLevels {
  chiya: number;
  magnet: number;
  momo: number;
  hoverboard: number;
}

export interface ActivePowerups {
  chiyaBoost: number;
  magnet: number;
  momoMultiplier: number;
  hoverboardShield: number;
  hoverboardCooldown: number;
}

export interface HudSnapshot {
  score: number;
  distance: number;
  rupees: number;
  changa: number;
  multiplier: number;
  zoneId: ZoneId;
  speedKmh: number;
  chaserProximity: number;
  powerups: ActivePowerups;
  crashReason?: string;
}

export interface SaveData {
  rupees: number;
  changa: number;
  bestScore: number;
  bestDistance: number;
  unlockedCharacters: CharacterId[];
  unlockedHoverboards: HoverboardId[];
  unlockedZones: ZoneId[];
  selectedCharacter: CharacterId;
  selectedHoverboard: HoverboardId;
  selectedZone: ZoneId;
  powerupLevels: PowerupLevels;
  muted: boolean;
}
