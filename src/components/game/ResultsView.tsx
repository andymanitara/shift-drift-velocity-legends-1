import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Home, Share2, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useGameStore } from '@/store/gameStore';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
export function ResultsView() {
  const lastRun = useGameStore(s => s.lastRun);
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const startCountdown = useGameStore(s => s.startCountdown);
  if (!lastRun) return null;
  // Mock data for the chart since we don't store full telemetry yet
  const mockChartData = [
    { time: 0, rpm: 1000 },
    { time: 1, rpm: 4000 },
    { time: 2, rpm: 7000 },
    { time: 3, rpm: 5000 }, // Shift
    { time: 4, rpm: 6500 },
    { time: 5, rpm: 8000 },
    { time: 6, rpm: 6000 }, // Shift
    { time: 7, rpm: 7500 },
    { time: 8, rpm: 8500 },
  ];
  const isWin = lastRun.grade === 'S' || lastRun.grade === 'A';
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-background to-background z-0" />
      <div className={`absolute top-0 left-0 right-0 h-1/2 opacity-20 blur-3xl ${isWin ? 'bg-neon-blue' : 'bg-neon-pink'}`} />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 w-full max-w-md space-y-8"
      >
        {/* Header Grade */}
        <div className="text-center space-y-2">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-sm font-mono text-muted-foreground uppercase tracking-[0.2em]"
          >
            Race Complete
          </motion.div>
          <motion.div 
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.5, delay: 0.3 }}
            className={`text-8xl font-display font-bold italic ${isWin ? 'text-neon-blue drop-shadow-neon-blue' : 'text-white'}`}
          >
            {lastRun.grade || 'B'}
          </motion.div>
        </div>
        {/* Main Stats Card */}
        <Card className="bg-black/40 border-white/10 backdrop-blur-md p-6 space-y-6">
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground uppercase">Final Time</div>
              <div className="text-3xl font-mono font-bold text-white">
                {(lastRun.timeMs / 1000).toFixed(3)}<span className="text-sm text-muted-foreground ml-1">s</span>
              </div>
            </div>
            <div className="space-y-1 text-right">
              <div className="text-xs text-muted-foreground uppercase">Top Speed</div>
              <div className="text-3xl font-mono font-bold text-white">
                {Math.floor(lastRun.maxSpeed * 3.6)}<span className="text-sm text-muted-foreground ml-1">km/h</span>
              </div>
            </div>
          </div>
          <div className="h-px bg-white/10" />
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-neon-blue" />
              <span className="text-sm text-gray-300">Perfect Shifts</span>
            </div>
            <span className="text-xl font-bold text-white">{lastRun.perfectShifts}</span>
          </div>
          {/* Mini Chart */}
          <div className="h-24 w-full pt-4 opacity-50">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockChartData}>
                <YAxis domain={[0, 9000]} hide />
                <Line 
                  type="monotone" 
                  dataKey="rpm" 
                  stroke={isWin ? "#00F0FF" : "#FF003C"} 
                  strokeWidth={2} 
                  dot={false} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        {/* Actions */}
        <div className="space-y-3">
          <Button onClick={startCountdown} className="w-full h-14 text-lg font-display italic uppercase btn-neon">
            <RotateCcw className="mr-2 w-5 h-5" />
            Race Again
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={resetToMenu} variant="outline" className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-white">
              <Home className="mr-2 w-4 h-4" />
              Garage
            </Button>
            <Button variant="outline" className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-white">
              <Share2 className="mr-2 w-4 h-4" />
              Share
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}