import React from 'react';
import { useGameStore } from '@/store/gameStore';
import { RaceEngine } from '@/game/RaceEngine';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Trophy, Zap, Settings, Play } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
export function HomePage() {
  const gameState = useGameStore(s => s.gameState);
  const startGame = useGameStore(s => s.startGame);
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const lastRun = useGameStore(s => s.lastRun);
  if (gameState === 'RACING') {
    return <RaceEngine />;
  }
  return (
    <AppLayout container={false} className="bg-background h-screen overflow-hidden">
      <div className="relative h-full flex flex-col items-center justify-between py-12 px-6">
        <ThemeToggle className="absolute top-4 right-4" />
        {/* Header */}
        <div className="text-center space-y-2 z-10 mt-8">
          <h1 className="text-5xl md:text-7xl font-display font-bold italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-white drop-shadow-neon-blue">
            VELOCITY
            <br />
            LEGENDS
          </h1>
          <p className="text-neon-pink font-mono tracking-widest text-sm md:text-base uppercase">
            Underground Drag Racing
          </p>
        </div>
        {/* Main Content Area (Car Display Placeholder) */}
        <div className="flex-1 w-full flex items-center justify-center relative">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-blue/5 to-transparent opacity-50 pointer-events-none" />
            {/* Car Silhouette / Graphic */}
            <div className="relative w-64 h-64 md:w-96 md:h-96 bg-black/50 rounded-full border border-white/10 flex items-center justify-center shadow-2xl shadow-neon-blue/20 backdrop-blur-sm animate-float">
                <div className="text-center space-y-4">
                    <div className="text-6xl">🏎️</div>
                    <div className="text-muted-foreground font-mono text-xs">STREET CLASS D</div>
                </div>
            </div>
        </div>
        {/* Results Overlay (if finished) */}
        {gameState === 'FINISHED' && lastRun && (
            <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 animate-fade-in">
                <h2 className="text-4xl font-display text-white mb-8 italic">RACE FINISHED</h2>
                <div className="grid grid-cols-2 gap-8 w-full max-w-md mb-8">
                    <div className="text-center">
                        <div className="text-sm text-muted-foreground uppercase">Time</div>
                        <div className="text-4xl font-mono text-neon-blue">{(lastRun.timeMs / 1000).toFixed(3)}s</div>
                    </div>
                    <div className="text-center">
                        <div className="text-sm text-muted-foreground uppercase">Top Speed</div>
                        <div className="text-4xl font-mono text-white">{Math.floor(lastRun.maxSpeed * 3.6)} <span className="text-sm">KM/H</span></div>
                    </div>
                </div>
                <div className="flex gap-4 w-full max-w-md">
                    <Button onClick={resetToMenu} variant="outline" className="flex-1 h-14 border-white/20 text-white hover:bg-white/10">
                        GARAGE
                    </Button>
                    <Button onClick={startGame} className="flex-1 h-14 btn-neon">
                        RETRY
                    </Button>
                </div>
            </div>
        )}
        {/* Footer Controls */}
        <div className="w-full max-w-md space-y-4 z-10 mb-8">
            {gameState === 'MENU' && (
                <Button 
                    onClick={startGame}
                    className="w-full h-16 text-xl btn-neon group"
                >
                    <Play className="mr-2 w-6 h-6 fill-current group-hover:scale-110 transition-transform" />
                    QUICK RACE
                </Button>
            )}
            <div className="grid grid-cols-3 gap-4">
                <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-4 hover:bg-white/5 text-muted-foreground hover:text-neon-blue transition-colors">
                    <Trophy className="w-6 h-6" />
                    <span className="text-[10px] uppercase tracking-wider">Rank</span>
                </Button>
                <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-4 hover:bg-white/5 text-muted-foreground hover:text-neon-pink transition-colors">
                    <Zap className="w-6 h-6" />
                    <span className="text-[10px] uppercase tracking-wider">Tune</span>
                </Button>
                <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-4 hover:bg-white/5 text-muted-foreground hover:text-white transition-colors">
                    <Settings className="w-6 h-6" />
                    <span className="text-[10px] uppercase tracking-wider">Settings</span>
                </Button>
            </div>
        </div>
      </div>
    </AppLayout>
  );
}