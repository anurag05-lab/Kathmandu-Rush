import { RotateCcw, ShoppingBag, Home } from 'lucide-react';
import { HudSnapshot, SaveData } from '../types/game';

interface GameOverModalProps {
  hud: HudSnapshot;
  save: SaveData;
  isNewBest: boolean;
  onRestart: () => void;
  onOpenShop: () => void;
  onTitle: () => void;
}

export function GameOverModal({
  hud,
  save,
  isNewBest,
  onRestart,
  onOpenShop,
  onTitle,
}: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-[#191216] p-6 shadow-2xl">
        <div className="text-center">
          {isNewBest && (
            <span className="mb-2 inline-block rounded-md bg-amber-500 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-stone-950">
              New High Score!
            </span>
          )}
          <h2 className="text-2xl font-black tracking-tight text-amber-50">
            CAUGHT BY THE ROAD DOG!
          </h2>
          <p className="mt-1 text-xs font-semibold text-rose-300">
            {hud.crashReason ?? 'The barking Kathmandu street dog caught up!'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[11px] font-bold uppercase text-stone-400">Run Score</div>
            <div className="tabular-nums text-xl font-black text-amber-50">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[11px] font-bold uppercase text-stone-400">Best Score</div>
            <div className="tabular-nums text-xl font-black text-amber-300">
              {save.bestScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[11px] font-bold uppercase text-stone-400">Distance</div>
            <div className="tabular-nums text-lg font-extrabold text-stone-100">{hud.distance} m</div>
          </div>
          <div className="rounded-xl bg-white/5 p-3">
            <div className="text-[11px] font-bold uppercase text-stone-400">Loot Earned</div>
            <div className="tabular-nums text-lg font-extrabold text-amber-300">
              +रु {hud.rupees} · +{hud.changa} 🪁
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 py-3 text-sm font-black text-stone-950 shadow-lg transition hover:brightness-110"
          >
            <RotateCcw className="h-4 w-4" />
            RUN AGAIN [ENTER]
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-extrabold text-stone-100 hover:bg-white/15"
            >
              <ShoppingBag className="h-4 w-4 text-emerald-400" />
              BAZAAR SHOP
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-white/5 py-2.5 text-xs font-extrabold text-stone-300 hover:bg-white/10"
            >
              <Home className="h-4 w-4" />
              HOME PAGE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
