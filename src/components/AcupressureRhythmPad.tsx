import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface AcupressureRhythmPadProps {
  acupointName: string;
  acupointCode: string;
  disabledNote?: string;
}

type RhythmPhase = 'idle' | 'inhale_touch' | 'exhale_press' | 'hold_steady' | 'release';

const PHASE_LABEL: Record<RhythmPhase, string> = {
  idle: '随自然呼吸轻揉，疼痛即停。',
  inhale_touch: '吸气 · 自然放松，指腹轻贴定位',
  exhale_press: '呼气 · 缓沉按揉至微酸胀',
  hold_steady: '守息 · 匀力停按，不猛压',
  release: '缓抬 · 轻舒回气',
};

function triggerGentleHaptic(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported devices
    }
  }
}

export function AcupressureRhythmPad({
  acupointName,
  acupointCode,
  disabledNote,
}: AcupressureRhythmPadProps) {
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<RhythmPhase>('idle');
  const [cycles, setCycles] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const soundOnRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  const cleanupAudio = () => {
    if (audioTimerRef.current) {
      window.clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const triggerManagedChime = (freq: number) => {
    if (typeof window === 'undefined') return;
    try {
      cleanupAudio();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
      audioTimerRef.current = window.setTimeout(() => {
        if (audioCtxRef.current === ctx) {
          ctx.close().catch(() => {});
          audioCtxRef.current = null;
        }
        audioTimerRef.current = null;
      }, 450);
    } catch {
      // Ignore audio context restrictions
    }
  };

  useEffect(() => {
    setActive(false);
    setPhase('idle');
    setCycles(0);
    cleanupAudio();
  }, [acupointCode]);

  useEffect(() => {
    if (!active) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      cleanupAudio();
      setPhase('idle');
      return;
    }

    const sequence: { next: RhythmPhase; ms: number; freq: number }[] = [
      { next: 'inhale_touch', ms: 2000, freq: 440 },
      { next: 'exhale_press', ms: 2600, freq: 528 },
      { next: 'hold_steady', ms: 2200, freq: 594 },
      { next: 'release', ms: 2000, freq: 396 },
    ];

    let step = 0;
    const runStep = () => {
      const item = sequence[step];
      setPhase(item.next);
      triggerGentleHaptic(item.next === 'exhale_press' ? [14, 40, 14] : 10);
      if (soundOnRef.current) triggerManagedChime(item.freq);

      timerRef.current = window.setTimeout(() => {
        step += 1;
        if (step >= sequence.length) {
          step = 0;
          setCycles((c) => c + 1);
        }
        runStep();
      }, item.ms);
    };

    runStep();
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      cleanupAudio();
    };
  }, [active]);

  if (disabledNote) {
    return (
      <div className="rhythm-disabled-note" role="note">
        {disabledNote}
      </div>
    );
  }

  return (
    <div className={`rhythm-banner ${active ? 'is-running' : ''} phase-${phase}`}>
      <div className="rhythm-banner-copy">
        <div className="rhythm-banner-title">
          <strong>按揉息律</strong>
          {active && <span className="rhythm-cycle-pill">第 {cycles + 1} 息</span>}
        </div>
        <p className="rhythm-banner-beat" aria-live="polite">
          {PHASE_LABEL[phase]}
        </p>
      </div>

      <svg viewBox="0 0 114 30" className="rhythm-wave-svg" aria-hidden="true" fill="none">
        <path
          d="M1 21c10 0 10-12 20-12s11 12 21 12 11-12 21-12 11 12 21 12 11-12 21-12h8"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path d="M1 26h111" stroke="currentColor" opacity="0.35" strokeDasharray="1 4" />
      </svg>

      <div className="rhythm-banner-actions">
        <button
          type="button"
          className={`rhythm-sound-btn ${soundOn ? 'active' : ''}`}
          onClick={() => {
            const next = !soundOn;
            setSoundOn(next);
            if (next) triggerManagedChime(528);
          }}
          title={soundOn ? '关闭提示音' : '开启轻柔提示音'}
          aria-label={soundOn ? '关闭提示音' : '开启提示音'}
        >
          {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
        </button>

        <button
          type="button"
          className="rhythm-stamp-btn"
          aria-pressed={active}
          aria-label={active ? `停止${acupointName}按揉呼吸节律` : `开启${acupointName}按揉呼吸节律`}
          onClick={() => {
            triggerGentleHaptic(18);
            setActive((prev) => !prev);
          }}
        >
          <span>{active ? '停' : '启'}</span>
          <span>息</span>
        </button>
      </div>
    </div>
  );
}
