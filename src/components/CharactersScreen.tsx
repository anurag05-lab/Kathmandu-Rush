import { ArrowLeft, Check, Lock, Play, ShoppingBag } from 'lucide-react';
import { CHARACTERS, HOVERBOARDS } from '../data/catalog';
import { CharacterId, HoverboardId, SaveData } from '../types/game';

interface CharactersScreenProps {
  save: SaveData;
  onBack: () => void;
  onOpenShop: () => void;
  onStart: () => void;
  onUnlockCharacter: (id: CharacterId) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onUnlockBoard: (id: HoverboardId) => void;
  onSelectBoard: (id: HoverboardId) => void;
}

export function CharactersScreen({
  save,
  onBack,
  onOpenShop,
  onStart,
  onUnlockCharacter,
  onSelectCharacter,
  onUnlockBoard,
  onSelectBoard,
}: CharactersScreenProps) {
  const canAfford = (rupees: number, changa: number) =>
    save.rupees >= rupees && save.changa >= changa;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#171114]/92 px-3.5 py-2 text-xs font-extrabold text-stone-100 transition hover:border-amber-400/50"
          >
            <ArrowLeft className="h-4 w-4" />
            HOME
          </button>
          <div className="rounded-xl border border-amber-500/25 bg-[#171114]/92 px-4 py-2">
            <h1 className="text-sm font-black tracking-wide text-amber-50">
              NEPALI RUNNERS & HOVERBOARDS
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-[#171114]/92 px-3.5 py-2 text-xs font-extrabold">
            <span className="tabular-nums text-amber-300">रु {save.rupees.toLocaleString()}</span>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="tabular-nums text-rose-300">🪁 {save.changa}</span>
          </div>
          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-[#171114]/92 px-3.5 py-2 text-xs font-extrabold text-emerald-300 hover:bg-emerald-950/60"
          >
            <ShoppingBag className="h-4 w-4" />
            SHOP
          </button>
        </div>
      </div>

      {/* Right-side Characters & Boards Drawer leaving 3D Hero Live Preview unobstructed */}
      <div className="pointer-events-auto ml-auto flex max-h-[76vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-amber-500/30 bg-[#171114]/94 shadow-2xl">
        <div className="overflow-y-auto p-4 space-y-5">
          <div>
            <div className="mb-2.5 text-[11px] font-black uppercase tracking-widest text-amber-400">
              Characters & Outfits
            </div>
            <div className="grid gap-2.5">
              {CHARACTERS.map((char) => {
                const unlocked = save.unlockedCharacters.includes(char.id);
                const selected = save.selectedCharacter === char.id;
                const affordable = canAfford(char.costRupees, char.costChanga);

                return (
                  <div
                    key={char.id}
                    className={`rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-amber-400 bg-amber-500/12'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/40"
                          style={{ backgroundColor: char.primaryColor }}
                        />
                        <span className="text-sm font-black text-stone-100">{char.name}</span>
                        <span className="text-[11px] font-bold text-amber-300">
                          · {char.subtitle}
                        </span>
                      </div>
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectCharacter(char.id)}
                          className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black ${
                            selected
                              ? 'bg-amber-500 text-stone-950'
                              : 'bg-white/12 text-stone-100 hover:bg-white/20'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                          {selected ? 'EQUIPPED' : 'EQUIP'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onUnlockCharacter(char.id)}
                          className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black ${
                            affordable
                              ? 'bg-emerald-500 text-stone-950 hover:brightness-110'
                              : 'cursor-not-allowed bg-white/5 text-stone-500'
                          }`}
                        >
                          <Lock className="h-3 w-3" />
                          रु {char.costRupees} + 🪁 {char.costChanga}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-stone-400">{char.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2.5 text-[11px] font-black uppercase tracking-widest text-sky-400">
              Hoverboard Shields
            </div>
            <div className="grid gap-2.5">
              {HOVERBOARDS.map((board) => {
                const unlocked = save.unlockedHoverboards.includes(board.id);
                const selected = save.selectedHoverboard === board.id;
                const affordable = canAfford(board.costRupees, board.costChanga);

                return (
                  <div
                    key={board.id}
                    className={`rounded-xl border p-3.5 transition ${
                      selected
                        ? 'border-sky-400 bg-sky-500/12'
                        : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-black text-stone-100">{board.name}</span>
                        <span className="ml-2 text-[11px] font-bold text-sky-300">
                          {board.subtitle}
                        </span>
                      </div>
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectBoard(board.id)}
                          className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black ${
                            selected
                              ? 'bg-sky-400 text-stone-950'
                              : 'bg-white/12 text-stone-100 hover:bg-white/20'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                          {selected ? 'EQUIPPED' : 'EQUIP'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onUnlockBoard(board.id)}
                          className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-black ${
                            affordable
                              ? 'bg-emerald-500 text-stone-950 hover:brightness-110'
                              : 'cursor-not-allowed bg-white/5 text-stone-500'
                          }`}
                        >
                          <Lock className="h-3 w-3" />
                          रु {board.costRupees} + 🪁 {board.costChanga}
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-stone-400">{board.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-black/30 p-3.5">
          <button
            type="button"
            onClick={onStart}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-2.5 text-sm font-black text-stone-950 shadow-lg transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            PLAY WITH EQUIPPED RUNNER
          </button>
        </div>
      </div>
    </div>
  );
}
