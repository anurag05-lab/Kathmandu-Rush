import {
  CharacterSpec,
  HoverboardSpec,
  PowerupUpgradeSpec,
  SaveData,
  ZoneSpec,
} from '../types/game';

export const CHARACTERS: CharacterSpec[] = [
  {
    id: 'student',
    name: 'Aarav',
    subtitle: 'Kathmandu Student',
    description: 'Late for morning class in Pulchowk, sprinting with a trusty canvas backpack.',
    costRupees: 0,
    costChanga: 0,
    primaryColor: '#e04f38',
    accentColor: '#f3b73f',
    hatStyle: 'none',
    outfitStyle: 'hoodie',
  },
  {
    id: 'dhaka',
    name: 'Maya',
    subtitle: 'Dhaka Topi Explorer',
    description: 'Weaves through Ason alleys wearing a classic Palpali Dhaka Topi & crimson kurta.',
    costRupees: 80,
    costChanga: 2,
    primaryColor: '#b91c46',
    accentColor: '#f6c343',
    hatStyle: 'dhaka_topi',
    outfitStyle: 'kurta',
  },
  {
    id: 'daura',
    name: 'Bikram',
    subtitle: 'Daura-Suruwal Heritage',
    description: 'Dressed in crisp ivory Daura-Suruwal, dark askot waistcoat, and heritage Topi.',
    costRupees: 160,
    costChanga: 4,
    primaryColor: '#ebe5d8',
    accentColor: '#2c3e50',
    hatStyle: 'dhaka_topi',
    outfitStyle: 'daura',
  },
  {
    id: 'trekker',
    name: 'Tenzing',
    subtitle: 'Himalayan Trekker',
    description: 'Alpine parka, wool beanie, and trail boots built for high-altitude sprints.',
    costRupees: 240,
    costChanga: 6,
    primaryColor: '#1d7a8c',
    accentColor: '#f4842f',
    hatStyle: 'beanie',
    outfitStyle: 'parka',
  },
];

export const HOVERBOARDS: HoverboardSpec[] = [
  {
    id: 'changa',
    name: 'Flying Changa',
    subtitle: 'Paper Kite Glider',
    description: 'Traditional diamond bamboo-and-paper kite that absorbs one crash impact.',
    costRupees: 0,
    costChanga: 0,
    accentColor: '#f59e0b',
  },
  {
    id: 'mini_tempo',
    name: 'Mini-Tempo',
    subtitle: 'Hovering Safa Rickshaw',
    description: 'Compact hovering Kathmandu electric Tempo with glowing brass thrusters & crash shield.',
    costRupees: 120,
    costChanga: 3,
    accentColor: '#2563eb',
  },
];

export const POWERUP_UPGRADES: PowerupUpgradeSpec[] = [
  {
    id: 'chiya',
    name: 'Masala Chiya Boost',
    subtitle: 'Super-Speed & Smash',
    description: 'Extends invincibility and super-speed tea surge by +1.5s per level.',
    baseDuration: 6.5,
    bonusPerLevel: 1.5,
    maxLevel: 5,
    baseCostRupees: 60,
  },
  {
    id: 'magnet',
    name: 'Prayer Wheel Magnet',
    subtitle: '3-Lane Coin Pull',
    description: 'Extends Mani Prayer Wheel coin magnetism by +1.8s per level.',
    baseDuration: 8.5,
    bonusPerLevel: 1.8,
    maxLevel: 5,
    baseCostRupees: 60,
  },
  {
    id: 'momo',
    name: 'Steaming Momo Plate',
    subtitle: 'Score Multiplier',
    description: 'Keeps Momo multiplier combos active +2.0s longer per level.',
    baseDuration: 10.0,
    bonusPerLevel: 2.0,
    maxLevel: 5,
    baseCostRupees: 70,
  },
  {
    id: 'hoverboard',
    name: 'Hoverboard Shield',
    subtitle: 'Crash Protection',
    description: 'Extends Flying Changa & Mini-Tempo glide shield by +2.0s per level.',
    baseDuration: 12.0,
    bonusPerLevel: 2.0,
    maxLevel: 5,
    baseCostRupees: 80,
  },
];

export const ZONES: ZoneSpec[] = [
  {
    id: 'thamel',
    name: 'Thamel & Ason',
    subtitle: 'Bustling Brick Alleys',
    description: 'Carved Newari windows, crowded bazaar stalls, pagoda eaves, and golden afternoon haze.',
    costRupees: 0,
    costChanga: 0,
    skyHex: 0xf4c27a,
    fogHex: 0xe6af73,
    fogDensity: 0.0115,
    sunHex: 0xfff0cc,
    sunIntensity: 2.6,
    hemiSkyHex: 0x87b8e8,
    hemiGroundHex: 0x7a482b,
    roadTintHex: 0x3b383c,
    accentHex: '#e67e22',
  },
  {
    id: 'tihar',
    name: 'Tihar Festival',
    subtitle: 'Marigold & Diyo Twilight',
    description: 'Dusk streets illuminated by clay oil lamps, marigold garlands, and festive lanterns.',
    costRupees: 150,
    costChanga: 4,
    skyHex: 0x261738,
    fogHex: 0x2d1a3e,
    fogDensity: 0.0125,
    sunHex: 0xffb35c,
    sunIntensity: 1.9,
    hemiSkyHex: 0x6b4b9e,
    hemiGroundHex: 0x422419,
    roadTintHex: 0x2b2533,
    accentHex: '#f59e0b',
  },
  {
    id: 'himalaya',
    name: 'Himalayan Road',
    subtitle: 'Nagarkot Pine & Peaks',
    description: 'Crisp mountain air, fluttering lungta prayer flags, pine ridges, and snowy peaks.',
    costRupees: 280,
    costChanga: 7,
    skyHex: 0x8bc6ec,
    fogHex: 0xaad4f0,
    fogDensity: 0.0085,
    sunHex: 0xfff8eb,
    sunIntensity: 2.9,
    hemiSkyHex: 0x9dd4ff,
    hemiGroundHex: 0x4a5d4e,
    roadTintHex: 0x464b52,
    accentHex: '#0ea5e9',
  },
];

export const STORAGE_KEY = 'kathmandu_rush_save_v1';

export const DEFAULT_SAVE: SaveData = {
  rupees: 0,
  changa: 0,
  bestScore: 0,
  bestDistance: 0,
  unlockedCharacters: ['student'],
  unlockedHoverboards: ['changa'],
  unlockedZones: ['thamel'],
  selectedCharacter: 'student',
  selectedHoverboard: 'changa',
  selectedZone: 'thamel',
  powerupLevels: {
    chiya: 1,
    magnet: 1,
    momo: 1,
    hoverboard: 1,
  },
  muted: false,
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, powerupLevels: { ...DEFAULT_SAVE.powerupLevels } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      powerupLevels: {
        ...DEFAULT_SAVE.powerupLevels,
        ...(parsed.powerupLevels ?? {}),
      },
      unlockedCharacters:
        Array.isArray(parsed.unlockedCharacters) && parsed.unlockedCharacters.length
          ? parsed.unlockedCharacters
          : ['student'],
      unlockedHoverboards:
        Array.isArray(parsed.unlockedHoverboards) && parsed.unlockedHoverboards.length
          ? parsed.unlockedHoverboards
          : ['changa'],
      unlockedZones:
        Array.isArray(parsed.unlockedZones) && parsed.unlockedZones.length
          ? parsed.unlockedZones
          : ['thamel'],
    };
  } catch {
    return { ...DEFAULT_SAVE, powerupLevels: { ...DEFAULT_SAVE.powerupLevels } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}
