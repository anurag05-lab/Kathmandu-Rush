import { useState } from 'react';
import { ArrowLeft, Check, Lock, Play, Sparkles, ArrowUpCircle } from 'lucide-react';
import {
  CHARACTERS,
  HOVERBOARDS,
  POWERUP_UPGRADES,
  ZONES,
} from '../data/catalog';
import {
  CharacterId,
  HoverboardId,
  PowerupUpgradeId,
  SaveData,
  ZoneId,
} from '../types/game';

interface ShopScreenProps {
  save: SaveData;
  initialTab?: 'upgrades' | 'outfits' | 'zones';
  onBack: () => void;
  onStart: () => void;
  onUpgradePowerup: (id: PowerupUpgradeId) => void;
  onUnlockCharacter: (id: CharacterId) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onUnlockBoard: (id: HoverboardId) => void;
  onSelectBoard: (id: HoverboardId) => void;
  onUnlockZone: (id: ZoneId) => void;
  onSelectZone: (id: ZoneId) => void;
}

export function ShopScreen({
  save,
  initialTab = 'upgrades',
  onBack,
  onStart,
  onUpgradePowerup,
  onUnlockCharacter,
  onSelectCharacter,
  onUnlockBoard,
  onSelectBoard,
  onUnlockZone,
  onSelectZone,
}: ShopScreenProps) {
  const [tab, setTab] = useState<'upgrades' | 'outfits' | 'zones'>(initialTab);

  const canAfford = (rupees: number, changa = 0) =>
    save.rupees >= rupees && save.changa >= changa;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#100b0d]/95 p-4 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-amber-500/35 bg-[#181115] shadow-2xl">
        {/* Top Store Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-extrabold text-stone-100 hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              HOME
            </button>
            <div>
              <h1 className="text-lg font-black tracking-wide text-amber-50">
                KATHMANDU BAZAAR SHOP
              </h1>
              <p className="text-xs text-stone-400">
                Spend collected Rupees & Changa tokens on outfits, upgrades, and zones
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-black/40 px-3.5 py-2 text-xs font-extrabold">
              <span className="tabular-nums text-amber-300">रु {save.rupees.toLocaleString()}</span>
              <span className="h-3.5 w-px bg-white/15" />
              <span className="tabular-nums text-rose-300">🪁 {save.changa}</span>
            </div>
            <button
              type="button"
              onClick={onStart}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2 text-xs font-black text-stone-950 hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              PLAY
            </button>
          </div>
        </div>

        {/* Store Category Tabs */}
        <div className="flex gap-2 border-b border-white/10 bg-black/25 px-5 py-3">
          {(
            [
              ['upgrades', 'Power-Up Upgrades'],
              ['outfits', 'Characters & Outfits'],
              ['zones', 'Boards & Zones'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2 text-xs font-black transition ${
                tab === id
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-white/5 text-stone-300 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Store Body */}
        <div className="grid gap-3.5 overflow-y-auto p-5 sm:grid-cols-2">
          {tab === 'upgrades' &&
            POWERUP_UPGRADES.map((up) => {
              const level = save.powerupLevels[up.id] ?? 1;
              const isMax = level >= up.maxLevel;
              const cost = up.baseCostRupees * level;
              const affordable = !isMax && save.rupees >= cost;
              const currentDur = up.baseDuration + (level - 1) * up.bonusPerLevel;

              return (
                <div
                  key={up.id}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 font-black text-stone-100">
                        <Sparkles className="h-4 w-4 text-amber-400" />
                        {up.name}
                      </h3>
                      <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-black text-amber-300 tabular-nums">
                        LVL {level}/{up.maxLevel}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      {up.subtitle} · Active {currentDur.toFixed(1)}s
                    </p>
                    <p className="mt-2 text-xs text-stone-300">{up.description}</p>

                    {/* Level Pips */}
                    <div className="mt-3 flex gap-1.5">
                      {Array.from({ length: up.maxLevel }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-2 flex-1 rounded-full ${
                            idx < level ? 'bg-amber-400' : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    {isMax ? (
                      <div className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 py-2 text-xs font-black text-emerald-300">
                        <Check className="h-4 w-4" />
                        MAXED OUT
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onUpgradePowerup(up.id)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
                          affordable
                            ? 'bg-emerald-500 text-stone-950 hover:brightness-110'
                            : 'cursor-not-allowed bg-white/5 text-stone-500'
                        }`}
                      >
                        <ArrowUpCircle className="h-4 w-4" />
                        UPGRADE (रु {cost})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {tab === 'outfits' &&
            CHARACTERS.map((char) => {
              const unlocked = save.unlockedCharacters.includes(char.id);
              const selected = save.selectedCharacter === char.id;
              const affordable = canAfford(char.costRupees, char.costChanga);

              return (
                <div
                  key={char.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    selected
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded-full border border-white/30"
                          style={{ backgroundColor: char.primaryColor }}
                        />
                        <h3 className="font-black text-stone-100">{char.name}</h3>
                      </div>
                      <span className="text-[11px] font-bold uppercase text-amber-300">
                        {char.subtitle}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-400">{char.description}</p>
                  </div>

                  <div className="mt-4">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectCharacter(char.id)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black ${
                          selected
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-white/10 text-stone-100 hover:bg-white/20'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                        {selected ? 'EQUIPPED' : 'EQUIP'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onUnlockCharacter(char.id)}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black ${
                          affordable
                            ? 'bg-emerald-500 text-stone-950 hover:brightness-110'
                            : 'cursor-not-allowed bg-white/5 text-stone-500'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" />
                        BUY (रु {char.costRupees} + 🪁 {char.costChanga})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {tab === 'zones' && (
            <>
              {HOVERBOARDS.map((board) => {
                const unlocked = save.unlockedHoverboards.includes(board.id);
                const selected = save.selectedHoverboard === board.id;
                const affordable = canAfford(board.costRupees, board.costChanga);

                return (
                  <div
                    key={board.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      selected
                        ? 'border-sky-400 bg-sky-500/10'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-black text-stone-100">{board.name}</h3>
                        <span className="text-[11px] font-bold uppercase text-sky-300">
                          {board.subtitle}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-stone-400">{board.description}</p>
                    </div>
                    <div className="mt-4">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectBoard(board.id)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black ${
                            selected
                              ? 'bg-sky-400 text-stone-950'
                              : 'bg-white/10 text-stone-100 hover:bg-white/20'
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                          {selected ? 'EQUIPPED' : 'EQUIP BOARD'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onUnlockBoard(board.id)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black ${
                            affordable
                              ? 'bg-emerald-500 text-stone-950 hover:brightness-110'
                              : 'cursor-not-allowed bg-white/5 text-stone-500'
                          }`}
                        >
                          <Lock className="h-3.5 w-3.5" />
                          BUY (रु {board.costRupees} + 🪁 {board.costChanga})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {ZONES.map((zone) => {
                const unlocked = save.unlockedZones.includes(zone.id);
                const selected = save.selectedZone === zone.id;
                const affordable = canAfford(zone.costRupees, zone.costChanga);

                return (
                  <div
                    key={zone.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 ${
                      selected
                        ? 'border-emerald-400 bg-emerald-500/10'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="font-black text-stone-100">{zone.name}</h3>
                        <span className="text-[11px] font-bold uppercase text-emerald-300">
                          {zone.subtitle}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-stone-400">{zone.description}</p>
                    </div>
                    <div className="mt-4">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectZone(zone.id)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black ${
                            selected
                              ? 'bg-emerald-400 text-stone-950'
                              : 'bg-white/10 text-stone-100 hover:bg-white/20'
                          }`}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                          {selected ? 'ACTIVE ZONE' : 'SELECT ZONE'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onUnlockZone(zone.id)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black ${
                            affordable
                              ? 'bg-emerald-500 text-stone-950 hover:brightness-110'
                              : 'cursor-not-allowed bg-white/5 text-stone-500'
                          }`}
                        >
                          <Lock className="h-3.5 w-3.5" />
                          UNLOCK (रु {zone.costRupees} + 🪁 {zone.costChanga})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
