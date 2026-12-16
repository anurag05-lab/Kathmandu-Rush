import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CharactersScreen } from './components/CharactersScreen';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { ShopScreen } from './components/ShopScreen';
import { TitleOverlay } from './components/TitleOverlay';
import {
  CHARACTERS,
  HOVERBOARDS,
  POWERUP_UPGRADES,
  ZONES,
  loadSaveData,
  persistSaveData,
} from './data/catalog';
import { RunnerEngine } from './game/RunnerEngine';
import {
  CharacterId,
  GamePhase,
  HoverboardId,
  HudSnapshot,
  MenuScreen,
  PowerupUpgradeId,
  SaveData,
  ZoneId,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  distance: 0,
  rupees: 0,
  changa: 0,
  multiplier: 1,
  zoneId: 'thamel',
  speedKmh: 40,
  chaserProximity: 0.45,
  powerups: {
    chiyaBoost: 0,
    magnet: 0,
    momoMultiplier: 0,
    hoverboardShield: 0,
    hoverboardCooldown: 0,
  },
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundEngine.setMuted(loaded.muted);
    return loaded;
  });
  const [phase, setPhase] = useState<GamePhase>('title');
  const [menuScreen, setMenuScreen] = useState<MenuScreen>('home');
  const [hud, setHud] = useState<HudSnapshot>({ ...INITIAL_HUD, zoneId: save.selectedZone });
  const [isNewBest, setIsNewBest] = useState(false);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  const handleGameOver = useCallback((finalHud: HudSnapshot) => {
    setHud(finalHud);
    setPhase('gameover');
    setSave((prev) => {
      const newBest = finalHud.score > prev.bestScore;
      setIsNewBest(newBest);
      const next: SaveData = {
        ...prev,
        rupees: prev.rupees + finalHud.rupees,
        changa: prev.changa + finalHud.changa,
        bestScore: Math.max(prev.bestScore, finalHud.score),
        bestDistance: Math.max(prev.bestDistance, finalHud.distance),
      };
      persistSaveData(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initial = loadSaveData();
    const engine = new RunnerEngine(
      mount,
      {
        characterId: initial.selectedCharacter,
        hoverboardId: initial.selectedHoverboard,
        zoneId: initial.selectedZone,
        powerupLevels: initial.powerupLevels,
      },
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onGameOver: handleGameOver,
      }
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleGameOver]);

  const startRun = useCallback(() => {
    setIsNewBest(false);
    setMenuScreen('home');
    setPhase('playing');
    engineRef.current?.startRun();
  }, []);

  const pauseRun = useCallback(() => {
    setPhase('paused');
    engineRef.current?.pauseRun();
  }, []);

  const resumeRun = useCallback(() => {
    setPhase('playing');
    engineRef.current?.resumeRun();
  }, []);

  const returnToTitle = useCallback((targetScreen: MenuScreen = 'home') => {
    setPhase('title');
    setMenuScreen(targetScreen);
    engineRef.current?.returnToTitle();
  }, []);

  const toggleMute = useCallback(() => {
    updateSave((prev) => {
      const muted = !prev.muted;
      soundEngine.setMuted(muted);
      return { ...prev, muted };
    });
  }, [updateSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'title' && menuScreen !== 'home') {
        if (e.code === 'Escape') {
          e.preventDefault();
          setMenuScreen('home');
        }
        return;
      }
      if (phase === 'title' && menuScreen === 'home' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startRun();
      } else if (phase === 'playing' && e.code === 'Escape') {
        e.preventDefault();
        pauseRun();
      } else if (phase === 'paused' && e.code === 'Escape') {
        e.preventDefault();
        resumeRun();
      } else if (phase === 'gameover' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startRun();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuScreen, phase, pauseRun, resumeRun, startRun]);

  const handleUnlockCharacter = (id: CharacterId) => {
    const spec = CHARACTERS.find((c) => c.id === id);
    if (!spec) return;
    updateSave((prev) => {
      if (
        prev.unlockedCharacters.includes(id) ||
        prev.rupees < spec.costRupees ||
        prev.changa < spec.costChanga
      ) {
        return prev;
      }
      engineRef.current?.setCharacter(id);
      return {
        ...prev,
        rupees: prev.rupees - spec.costRupees,
        changa: prev.changa - spec.costChanga,
        unlockedCharacters: [...prev.unlockedCharacters, id],
        selectedCharacter: id,
      };
    });
  };

  const handleSelectCharacter = (id: CharacterId) => {
    if (!save.unlockedCharacters.includes(id)) return;
    engineRef.current?.setCharacter(id);
    updateSave((prev) => ({ ...prev, selectedCharacter: id }));
  };

  const handleUnlockBoard = (id: HoverboardId) => {
    const spec = HOVERBOARDS.find((b) => b.id === id);
    if (!spec) return;
    updateSave((prev) => {
      if (
        prev.unlockedHoverboards.includes(id) ||
        prev.rupees < spec.costRupees ||
        prev.changa < spec.costChanga
      ) {
        return prev;
      }
      engineRef.current?.setHoverboard(id);
      return {
        ...prev,
        rupees: prev.rupees - spec.costRupees,
        changa: prev.changa - spec.costChanga,
        unlockedHoverboards: [...prev.unlockedHoverboards, id],
        selectedHoverboard: id,
      };
    });
  };

  const handleSelectBoard = (id: HoverboardId) => {
    if (!save.unlockedHoverboards.includes(id)) return;
    engineRef.current?.setHoverboard(id);
    updateSave((prev) => ({ ...prev, selectedHoverboard: id }));
  };

  const handleUnlockZone = (id: ZoneId) => {
    const spec = ZONES.find((z) => z.id === id);
    if (!spec) return;
    updateSave((prev) => {
      if (
        prev.unlockedZones.includes(id) ||
        prev.rupees < spec.costRupees ||
        prev.changa < spec.costChanga
      ) {
        return prev;
      }
      engineRef.current?.setZone(id);
      return {
        ...prev,
        rupees: prev.rupees - spec.costRupees,
        changa: prev.changa - spec.costChanga,
        unlockedZones: [...prev.unlockedZones, id],
        selectedZone: id,
      };
    });
  };

  const handleSelectZone = (id: ZoneId) => {
    if (!save.unlockedZones.includes(id)) return;
    engineRef.current?.setZone(id);
    updateSave((prev) => ({ ...prev, selectedZone: id }));
  };

  const handleUpgradePowerup = (id: PowerupUpgradeId) => {
    const spec = POWERUP_UPGRADES.find((p) => p.id === id);
    if (!spec) return;
    updateSave((prev) => {
      const currentLevel = prev.powerupLevels[id] ?? 1;
      if (currentLevel >= spec.maxLevel) return prev;
      const cost = spec.baseCostRupees * currentLevel;
      if (prev.rupees < cost) return prev;
      const nextLevels = { ...prev.powerupLevels, [id]: currentLevel + 1 };
      engineRef.current?.setPowerupLevels(nextLevels);
      return {
        ...prev,
        rupees: prev.rupees - cost,
        powerupLevels: nextLevels,
      };
    });
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#141013]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {phase === 'title' && menuScreen === 'home' && (
        <TitleOverlay
          save={save}
          onStart={startRun}
          onOpenCharacters={() => setMenuScreen('characters')}
          onOpenShop={() => setMenuScreen('shop')}
          onSelectZone={handleSelectZone}
          onToggleMute={toggleMute}
        />
      )}

      {phase === 'title' && menuScreen === 'characters' && (
        <CharactersScreen
          save={save}
          onBack={() => setMenuScreen('home')}
          onOpenShop={() => setMenuScreen('shop')}
          onStart={startRun}
          onUnlockCharacter={handleUnlockCharacter}
          onSelectCharacter={handleSelectCharacter}
          onUnlockBoard={handleUnlockBoard}
          onSelectBoard={handleSelectBoard}
        />
      )}

      {phase === 'title' && menuScreen === 'shop' && (
        <ShopScreen
          save={save}
          onBack={() => setMenuScreen('home')}
          onStart={startRun}
          onUpgradePowerup={handleUpgradePowerup}
          onUnlockCharacter={handleUnlockCharacter}
          onSelectCharacter={handleSelectCharacter}
          onUnlockBoard={handleUnlockBoard}
          onSelectBoard={handleSelectBoard}
          onUnlockZone={handleUnlockZone}
          onSelectZone={handleSelectZone}
        />
      )}

      {(phase === 'playing' || phase === 'paused') && (
        <HudOverlay
          hud={hud}
          muted={save.muted}
          onToggleMute={toggleMute}
          onPause={pauseRun}
          onActivateHoverboard={() => engineRef.current?.activateHoverboard()}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          onResume={resumeRun}
          onRestart={startRun}
          onTitle={() => returnToTitle('home')}
        />
      )}

      {phase === 'gameover' && (
        <GameOverModal
          hud={hud}
          save={save}
          isNewBest={isNewBest}
          onRestart={startRun}
          onOpenShop={() => returnToTitle('shop')}
          onTitle={() => returnToTitle('home')}
        />
      )}
    </div>
  );
}
