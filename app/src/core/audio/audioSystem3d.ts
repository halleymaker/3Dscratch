export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ActiveSound {
  stop: () => void;
  nodes: AudioNode[];
}

/**
 * 里程碑4：AudioSystem3D（最小可用）
 * - WebAudio + PannerNode
 * - 不依赖 Scene：监听者位置使用外部注入（例如 player position）
 * - 资源管理：stopAll/teardown 必须断开节点并尽量关闭 AudioContext
 */
export class AudioSystem3D {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private active = new Map<string, ActiveSound>();
  private seq = 0;

  private getListenerPosition: () => Vec3;

  constructor(getListenerPosition: () => Vec3) {
    this.getListenerPosition = getListenerPosition;
  }

  play3DSound(name: string, position: Vec3): string | null {
    const AudioCtx = (globalThis as any).AudioContext ?? (globalThis as any).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.15;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
    }

    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return null;
    // 某些浏览器需要用户手势才能 resume；失败就降级为静默
    void ctx.resume?.().catch(() => {});

    // listener 位置（最小可用：用 player 位置）
    const lp = this.getListenerPosition();
    const listener = ctx.listener as any;
    try {
      if (listener?.positionX) {
        listener.positionX.value = lp.x;
        listener.positionY.value = lp.y;
        listener.positionZ.value = lp.z;
      } else if (listener?.setPosition) {
        listener.setPosition(lp.x, lp.y, lp.z);
      }
    } catch {
      // ignore
    }

    const panner = ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1;
    panner.maxDistance = 50;
    panner.rolloffFactor = 1;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 0;
    panner.coneOuterGain = 0;
    try {
      (panner as any).positionX ? ((panner as any).positionX.value = position.x) : panner.setPosition(position.x, position.y, position.z);
      (panner as any).positionY && ((panner as any).positionY.value = position.y);
      (panner as any).positionZ && ((panner as any).positionZ.value = position.z);
    } catch {
      // ignore
    }

    // 最小音源：oscillator（避免引入资源加载/解码复杂度）
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const id = `snd-${Date.now()}-${++this.seq}`;

    const freq = this.mapNameToFrequency(name);
    osc.type = "sine";
    osc.frequency.value = freq;

    // 简单包络：快速衰减
    const t0 = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.8, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);

    osc.connect(gain);
    gain.connect(panner);
    panner.connect(master);

    const stop = () => {
      try { osc.stop(); } catch {}
      [osc, gain, panner].forEach((n: any) => {
        try { n.disconnect(); } catch {}
      });
    };

    this.active.set(id, { stop, nodes: [osc, gain, panner, master] });

    try {
      osc.start();
      osc.stop(t0 + 0.4);
    } catch {
      stop();
      this.active.delete(id);
      return null;
    }

    osc.onended = () => {
      stop();
      this.active.delete(id);
    };

    return id;
  }

  stopAllSounds() {
    for (const s of this.active.values()) {
      s.stop();
    }
    this.active.clear();
  }

  async teardown() {
    this.stopAllSounds();
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    if (ctx) {
      try {
        await ctx.close();
      } catch {
        // ignore
      }
    }
  }

  private mapNameToFrequency(name: string): number {
    const v = String(name ?? "").trim().toLowerCase();
    if (v === "beep") return 440;
    if (v === "click") return 880;
    if (v === "low") return 220;
    // hash 到 220~880
    let h = 0;
    for (let i = 0; i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) >>> 0;
    return 220 + (h % 660);
  }
}

