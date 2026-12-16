import { Volume2, VolumeX, Play, Users, ShoppingBag, Shield } from 'lucide-react';
import { ZONES } from '../data/catalog';
import { SaveData, ZoneId } from '../types/game';

interface TitleOverlayProps {
  save: SaveData;
  onStart: () => void;
  onOpenCharacters: () => void;
  onOpenShop: () => void;
  onSelectZone: (zoneId: ZoneId) => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  save,
  onStart,
  onOpenCharacters,
  onOpenShop,
  onSelectZone,
  onToggleMute,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 sm:p-7">
      {/* Top Row: Bespoke Inline SVG Lockup + Wallet & Mute */}
      <div className="flex items-start justify-between gap-4">
        <svg
          viewBox="0 0 420 110"
          className="h-20 w-auto sm:h-24 drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)]"
          aria-label="Kathmandu Rush"
        >
          <path d="M20 26 L68 10 L116 26 L104 26 L104 33 L32 33 L32 26 Z" fill="#f59e0b" />
          <path d="M28 19 L68 5 L108 19 L98 19 L98 24 L38 24 L38 19 Z" fill="#dc2626" />
          <rect x="65" y="1" width="6" height="6" rx="1" fill="#fef08a" />
          <g transform="translate(132, 16)">
            <polygon points="0,8 8,0 16,8 8,16" fill="#f59e0b" />
            <polygon points="22,8 30,0 38,8 30,16" fill="#dc2626" />
            <polygon points="44,8 52,0 60,8 52,16" fill="#10b981" />
            <polygon points="66,8 74,0 82,8 74,16" fill="#0ea5e9" />
          </g>
          <text
            x="16"
            y="70"
            fill="#fdf6e9"
            fontSize="42"
            fontWeight="900"
            letterSpacing="1.5"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            KATHMANDU
          </text>
          <text
            x="18"
            y="102"
            fill="#f59e0b"
            fontSize="30"
            fontWeight="900"
            letterSpacing="6"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            RUSH
          </text>
          <text
            x="136"
            y="98"
            fill="#e2d9c8"
            fontSize="13"
            fontWeight="700"
            letterSpacing="2.5"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            3D NEPALI ENDLESS RUNNER
          </text>
        </svg>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-[#171114]/90 px-3.5 py-2 text-xs font-bold shadow-lg">
            <span className="tabular-nums text-amber-300">रु {save.rupees.toLocaleString()}</span>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="tabular-nums text-rose-300">🪁 {save.changa}</span>
            {save.bestScore > 0 && (
              <>
                <span className="h-3.5 w-px bg-white/15" />
                <span className="tabular-nums text-stone-300">
                  BEST {save.bestScore.toLocaleString()}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={save.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#171114]/90 text-amber-200 transition hover:border-amber-400/60 hover:bg-[#241a1f]"
          >
            {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Bottom Clean Home Dock: Zone Pills + Play / Characters / Shop */}
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3">
        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-[#171114]/92 px-4 py-3 shadow-2xl">
          {/* Zone Switcher */}
          <div className="flex items-center gap-1.5">
            {ZONES.map((z) => {
              const unlocked = save.unlockedZones.includes(z.id);
              const selected = save.selectedZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => (unlocked ? onSelectZone(z.id) : onOpenShop())}
                  className={`rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                    selected
                      ? 'bg-amber-500 text-stone-950'
                      : unlocked
                      ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                      : 'bg-white/5 text-stone-500 hover:text-stone-300'
                  }`}
                >
                  {unlocked ? z.name.split(' ')[0] : `🔒 ${z.name.split(' ')[0]}`}
                </button>
              );
            })}
          </div>

          {/* Primary Home Navigation: Characters, Shop, Play */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCharacters}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold tracking-wide text-stone-100 transition hover:border-amber-400/50 hover:bg-white/15"
            >
              <Users className="h-4 w-4 text-amber-400" />
              CHARACTERS
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-extrabold tracking-wide text-stone-100 transition hover:border-emerald-400/50 hover:bg-white/15"
            >
              <ShoppingBag className="h-4 w-4 text-emerald-400" />
              SHOP
            </button>

            <button
              type="button"
              onClick={onStart}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-6 py-2.5 text-sm font-black tracking-wide text-stone-950 shadow-lg transition hover:brightness-110 active:scale-95"
            >
              <Play className="h-4 w-4 fill-current" />
              PLAY
            </button>
          </div>
        </div>

        {/* Single flat control-hint line */}
        <div className="flex items-center gap-2 rounded-lg bg-[#171114]/82 px-3 py-1 text-[11px] font-semibold tracking-wide text-stone-300">
          <Shield className="h-3.5 w-3.5 text-sky-400" />
          <span>
            ← → / A D Lanes · ↑ / W / Space Jump · ↓ / S Roll/Slide · Shift / Double-Tap Hoverboard · Esc Pause
          </span>
        </div>
      </div>
    </div>
  );
}
