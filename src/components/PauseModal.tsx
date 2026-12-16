import { Play, RotateCcw, Home } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseModal({ onResume, onRestart, onTitle }: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/65 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-amber-500/35 bg-[#191216] p-6 text-center shadow-2xl">
        <h2 className="text-xl font-black tracking-wide text-amber-50">RUN PAUSED</h2>
        <p className="mt-1 text-xs text-stone-400">
          Take a breather — the barking Road Dog is right on your heels!
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-black text-stone-950 transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            RESUME [ESC]
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-bold text-stone-100 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" />
            RESTART RUN
          </button>

          <button
            type="button"
            onClick={onTitle}
            className="flex items-center justify-center gap-2 rounded-xl bg-white/5 py-2.5 text-sm font-bold text-stone-300 transition hover:bg-white/10"
          >
            <Home className="h-4 w-4" />
            HOME PAGE
          </button>
        </div>
      </div>
    </div>
  );
}
