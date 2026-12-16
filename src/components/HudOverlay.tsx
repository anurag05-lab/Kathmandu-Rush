import { Pause, Volume2, VolumeX, Shield, Flame, Magnet, Sparkles } from 'lucide-react';
import { ZONES } from '../data/catalog';
import { HudSnapshot } from '../types/game';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onActivateHoverboard: () => void;
}

export function HudOverlay({
  hud,
  muted,
  onToggleMute,
  onPause,
  onActivateHoverboard,
}: HudOverlayProps) {
  const zone = ZONES.find((z) => z.id === hud.zoneId) ?? ZONES[0];
  const { chiyaBoost, magnet, momoMultiplier, hoverboardShield, hoverboardCooldown } = hud.powerups;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Score, Multiplier, Distance & Zone */}
        <div className="flex flex-col gap-1.5 rounded-xl border border-amber-500/25 bg-[#171114]/86 px-4 py-2.5 shadow-lg">
          <div className="flex items-baseline gap-2.5">
            <span className="tabular-nums text-2xl font-black tracking-tight text-amber-50 sm:text-3xl">
              {hud.score.toLocaleString()}
            </span>
            {hud.multiplier > 1 && (
              <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-xs font-black text-white tabular-nums">
                {hud.multiplier}× MOMO
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-stone-300">
            <span className="tabular-nums">{hud.distance} m</span>
            <span className="h-3 w-px bg-white/15" />
            <span className="tabular-nums text-amber-300">{hud.speedKmh} km/h</span>
            <span className="h-3 w-px bg-white/15" />
            <span className="text-stone-400">{zone.name}</span>
          </div>
        </div>

        {/* Top-Right: Rupees, Changa Tokens & Audio/Pause Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/25 bg-[#171114]/86 px-3.5 py-2 text-sm font-extrabold shadow-lg">
            <span className="tabular-nums text-amber-300">रु {hud.rupees}</span>
            <span className="h-3.5 w-px bg-white/15" />
            <span className="tabular-nums text-rose-300">🪁 {hud.changa}</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#171114]/86 text-amber-200 transition hover:border-amber-400/60"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#171114]/86 text-stone-100 transition hover:border-amber-400/60"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Active Power-Ups & Hoverboard Trigger */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {chiyaBoost > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#1c130d]/90 px-3 py-1.5 text-xs font-extrabold text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              <span className="tabular-nums">Chiya Boost {chiyaBoost.toFixed(1)}s</span>
            </div>
          )}
          {magnet > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-yellow-400/50 bg-[#1c170d]/90 px-3 py-1.5 text-xs font-extrabold text-yellow-300">
              <Magnet className="h-3.5 w-3.5" />
              <span className="tabular-nums">Prayer Magnet {magnet.toFixed(1)}s</span>
            </div>
          )}
          {momoMultiplier > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-[#221016]/90 px-3 py-1.5 text-xs font-extrabold text-rose-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="tabular-nums">{hud.multiplier}× Momo {momoMultiplier.toFixed(1)}s</span>
            </div>
          )}
        </div>

        {/* Hoverboard Shield Action Button */}
        <button
          type="button"
          onClick={onActivateHoverboard}
          disabled={hoverboardShield > 0 || hoverboardCooldown > 0}
          className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-black transition ${
            hoverboardShield > 0
              ? 'border-sky-400 bg-sky-500/25 text-sky-200'
              : hoverboardCooldown > 0
              ? 'border-white/10 bg-[#171114]/80 text-stone-400'
              : 'border-sky-400/60 bg-[#0f1d2e]/90 text-sky-200 hover:bg-sky-900/80'
          }`}
        >
          <Shield className="h-4 w-4" />
          <span className="tabular-nums">
            {hoverboardShield > 0
              ? `SHIELD ${hoverboardShield.toFixed(1)}s`
              : hoverboardCooldown > 0
              ? `RECHARGE ${Math.ceil(hoverboardCooldown)}s`
              : 'HOVERBOARD [SHIFT]'}
          </span>
        </button>
      </div>
    </div>
  );
}
