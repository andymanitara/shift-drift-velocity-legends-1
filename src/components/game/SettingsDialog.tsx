import React from 'react';
import { Settings, Volume2, VolumeX, Smartphone, AlertTriangle, RotateCcw, Gamepad2, ArrowUp, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useGameStore } from '@/store/gameStore';
import { audioManager } from '@/game/AudioManager';
import { toast } from 'sonner';
export function SettingsDialog() {
  const isAudioEnabled = useGameStore(s => s.isAudioEnabled);
  const isHapticsEnabled = useGameStore(s => s.isHapticsEnabled);
  const toggleAudio = useGameStore(s => s.toggleAudio);
  const toggleHaptics = useGameStore(s => s.toggleHaptics);
  const setTutorialStep = useGameStore(s => s.setTutorialStep);
  const setGameMode = useGameStore(s => s.setGameMode);
  const setGameState = useGameStore(s => s.setGameState);
  const handleToggleAudio = () => {
    toggleAudio();
    audioManager.toggleMute();
  };
  const handleResetTutorial = () => {
    setTutorialStep(0);
    setGameMode('TUTORIAL');
    setGameState('RACING');
    toast.info("Tutorial reset. Good luck!");
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-white h-8 w-8">
          <Settings className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-black/90 border-white/10 text-white backdrop-blur-xl max-w-xs sm:max-w-md rounded-xl">
        <DialogHeader>
          <DialogTitle className="font-display italic text-xl flex items-center gap-2">
            <Settings className="w-5 h-5 text-neon-blue" />
            SETTINGS
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Configure your racing experience.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          {/* Audio Settings */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isAudioEnabled ? (
                <Volume2 className="w-5 h-5 text-neon-blue" />
              ) : (
                <VolumeX className="w-5 h-5 text-muted-foreground" />
              )}
              <div className="flex flex-col">
                <Label htmlFor="audio-toggle" className="font-bold">Master Audio</Label>
                <span className="text-xs text-muted-foreground">SFX and Engine sounds</span>
              </div>
            </div>
            <Switch
              id="audio-toggle"
              checked={isAudioEnabled}
              onCheckedChange={handleToggleAudio}
              className="data-[state=checked]:bg-neon-blue"
            />
          </div>
          {/* Haptics Settings */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className={`w-5 h-5 ${isHapticsEnabled ? 'text-neon-pink' : 'text-muted-foreground'}`} />
              <div className="flex flex-col">
                <Label htmlFor="haptics-toggle" className="font-bold">Haptic Feedback</Label>
                <span className="text-xs text-muted-foreground">Vibration on shift & launch</span>
              </div>
            </div>
            <Switch
              id="haptics-toggle"
              checked={isHapticsEnabled}
              onCheckedChange={toggleHaptics}
              className="data-[state=checked]:bg-neon-pink"
            />
          </div>
          {/* Controls Guide */}
          <div className="pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-400">
              <Gamepad2 className="w-4 h-4" /> Controls Guide
            </div>
            <div className="flex gap-2 h-24">
              {/* Left Side - Shift */}
              <div className="flex-1 bg-white/5 border border-white/10 rounded-lg flex flex-col items-center justify-center gap-1 text-center p-2 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-br from-neon-blue/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <ArrowUp className="w-6 h-6 text-neon-blue mb-1" />
                <span className="text-[10px] text-gray-400 font-mono uppercase">Tap Left Area</span>
                <span className="text-xs font-bold text-white">SHIFT GEAR</span>
              </div>
              {/* Right Side - Gas */}
              <div className="flex-1 bg-white/5 border border-white/10 rounded-lg flex flex-col items-center justify-center gap-1 text-center p-2 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-bl from-neon-pink/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <Zap className="w-6 h-6 text-neon-pink mb-1" />
                <span className="text-[10px] text-gray-400 font-mono uppercase">Hold Right Area</span>
                <span className="text-xs font-bold text-white">GAS / REV</span>
              </div>
            </div>
            <p className="text-[10px] text-center text-neon-blue font-mono">
              Tip: Perfect Shift in the Green Zone for a speed boost.
            </p>
          </div>
          {/* Danger Zone */}
          <div className="pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 mb-3 text-red-500 text-xs font-bold uppercase tracking-widest">
              <AlertTriangle className="w-3 h-3" /> Danger Zone
            </div>
            <Button
              variant="destructive"
              className="w-full bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/50"
              onClick={handleResetTutorial}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset Tutorial
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}