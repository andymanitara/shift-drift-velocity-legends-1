import { Howl, Howler } from 'howler';
import { ASSETS } from './assets';
class AudioManager {
  private sounds: Map<string, Howl> = new Map();
  private engineId: number | null = null;
  private skidId: number | null = null;
  private isMuted: boolean = false;
  private isSkidding: boolean = false;
  constructor() {
    this.init();
  }
  private init() {
    // Preload sounds
    this.sounds.set('start', new Howl({ src: [ASSETS.SFX_START], volume: 0.5 }));
    this.sounds.set('go', new Howl({ src: [ASSETS.SFX_GO], volume: 0.8 }));
    this.sounds.set('shift', new Howl({ src: [ASSETS.SFX_SHIFT_UP], volume: 0.6 }));
    this.sounds.set('finish', new Howl({ src: [ASSETS.SFX_FINISH], volume: 0.7 }));
    // Boost sound (reusing shift with higher pitch/rate)
    this.sounds.set('boost', new Howl({ src: [ASSETS.SFX_SHIFT_UP], volume: 0.8, rate: 1.5 }));
    // Turbo Flutter
    this.sounds.set('turbo', new Howl({ src: [ASSETS.SFX_TURBO], volume: 0.4, rate: 1.2 }));
    // Tire Squeal (Looping)
    this.sounds.set('skid', new Howl({ 
      src: [ASSETS.SFX_TIRE_SQUEAL], 
      loop: true, 
      volume: 0, // Start silent
      rate: 1.0 
    }));
    // Engine sounds need looping
    this.sounds.set('engine_idle', new Howl({
      src: [ASSETS.SFX_ENGINE_IDLE],
      loop: true,
      volume: 0.3,
      rate: 1.0
    }));
    this.sounds.set('engine_rev', new Howl({
      src: [ASSETS.SFX_ENGINE_REV],
      loop: true,
      volume: 0.0, // Start silent, blend in
      rate: 1.0
    }));
  }
  public async resumeContext() {
    if (Howler.ctx.state === 'suspended') {
      await Howler.ctx.resume();
    }
  }
  public playSfx(key: 'start' | 'go' | 'shift' | 'finish') {
    if (this.isMuted) return;
    const sound = this.sounds.get(key);
    if (sound) {
      sound.play();
      // Optionally play turbo on shift for extra flair
      if (key === 'shift') {
        this.playTurbo();
      }
    }
  }
  public playBoost() {
    if (this.isMuted) return;
    const sound = this.sounds.get('boost');
    if (sound) {
      sound.play();
    }
  }
  public playTurbo() {
    if (this.isMuted) return;
    const sound = this.sounds.get('turbo');
    if (sound) {
      // Small random rate variation for realism
      sound.rate(1.1 + Math.random() * 0.2);
      sound.play();
    }
  }
  public startSkid() {
    if (this.isMuted || this.isSkidding) return;
    const sound = this.sounds.get('skid');
    if (sound) {
      this.isSkidding = true;
      if (this.skidId === null) {
        this.skidId = sound.play();
      }
      // Fade in
      sound.fade(sound.volume(), 0.4, 200, this.skidId);
    }
  }
  public stopSkid() {
    if (!this.isSkidding) return;
    const sound = this.sounds.get('skid');
    if (sound && this.skidId !== null) {
      this.isSkidding = false;
      // Fade out
      sound.fade(sound.volume(), 0, 300, this.skidId);
      // We don't stop() it completely to avoid overhead of restarting, 
      // just fade to 0. It loops silently.
    }
  }
  public startEngine() {
    if (this.isMuted) return;
    if (this.engineId !== null) return; // Already running
    const idle = this.sounds.get('engine_idle');
    const rev = this.sounds.get('engine_rev');
    if (idle && rev) {
      this.engineId = idle.play();
      rev.play(); // Play both, mix volumes
      rev.volume(0);
    }
  }
  public updateEngine(rpm: number) {
    if (this.isMuted) return;
    // RPM range: 1000 - 9000
    // Rate range: 0.8 - 2.0
    const normalizedRpm = (rpm - 1000) / 8000; // 0.0 to 1.0
    const rate = 0.8 + (normalizedRpm * 1.2);
    const idle = this.sounds.get('engine_idle');
    const rev = this.sounds.get('engine_rev');
    if (idle && rev) {
      idle.rate(rate);
      rev.rate(rate);
      // Crossfade based on RPM
      // Low RPM: Mostly Idle sound
      // High RPM: Mostly Rev sound
      const revVol = Math.min(1, normalizedRpm * 1.5);
      const idleVol = Math.max(0, 0.4 - (normalizedRpm * 0.4));
      rev.volume(revVol * 0.6); // Cap max volume
      idle.volume(idleVol);
    }
  }
  public stopEngine() {
    const idle = this.sounds.get('engine_idle');
    const rev = this.sounds.get('engine_rev');
    const skid = this.sounds.get('skid');
    if (idle) idle.stop();
    if (rev) rev.stop();
    if (skid) skid.stop();
    this.engineId = null;
    this.skidId = null;
    this.isSkidding = false;
  }
  public toggleMute() {
    this.isMuted = !this.isMuted;
    Howler.mute(this.isMuted);
    return this.isMuted;
  }
  public getMuted() {
    return this.isMuted;
  }
}
export const audioManager = new AudioManager();