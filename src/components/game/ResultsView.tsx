import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Home, Share2, Award, Loader2, CheckCircle, Swords, AlertTriangle, Car, Link as LinkIcon, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { LineChart, Line, ResponsiveContainer, YAxis, XAxis, Tooltip, Legend } from 'recharts';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
export function ResultsView() {
  const lastRun = useGameStore(s => s.lastRun);
  const resetToMenu = useGameStore(s => s.resetToMenu);
  const startCountdown = useGameStore(s => s.startCountdown);
  const setGameState = useGameStore(s => s.setGameState);
  const gameMode = useGameStore(s => s.gameMode);
  const ghostTelemetry = useGameStore(s => s.ghostTelemetry);
  const opponentName = useGameStore(s => s.opponentName);
  const user = useUserStore(s => s.user);
  const submitRace = useUserStore(s => s.submitRace);
  const isSubmitting = useUserStore(s => s.isLoading);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [newUnlock, setNewUnlock] = useState<string | null>(null);
  const [submittedGhostId, setSubmittedGhostId] = useState<string | null>(null);
  const initialCarCount = useRef(user?.unlockedCars?.length || 0);
  useEffect(() => {
    if (lastRun && user && !hasSubmitted) {
      setHasSubmitted(true);
      // Submit race
      submitRace({
        userId: user.id,
        timeMs: lastRun.timeMs,
        grade: lastRun.grade,
        telemetry: lastRun.telemetry,
        stats: {
          perfectShifts: lastRun.perfectShifts,
          badShifts: lastRun.badShifts,
          maxSpeed: lastRun.maxSpeed
        },
        mode: gameMode,
        reactionTime: lastRun.reactionTime
      }).then((ghostId) => {
        if (ghostId) setSubmittedGhostId(ghostId);
        // Check for unlocks after submission completes
        const currentUser = useUserStore.getState().user;
        if (currentUser && currentUser.unlockedCars.length > initialCarCount.current) {
            setNewUnlock("NEW CAR UNLOCKED!");
            toast.success("You unlocked a new car! Check the Garage.");
        }
      });
    }
  }, [lastRun, user, hasSubmitted, submitRace, gameMode]);
  // Confetti Effect on Win
  useEffect(() => {
    if (lastRun && !lastRun.blownEngine && (lastRun.grade === 'S' || lastRun.grade === 'A' || gameMode === 'TUTORIAL')) {
      const duration = 3000;
      const end = Date.now() + duration;
      const frame = () => {
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#00F0FF', '#FF003C', '#FFFFFF']
        });
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#00F0FF', '#FF003C', '#FFFFFF']
        });
        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    }
  }, [lastRun, gameMode]);
  const handleShare = async () => {
    if (!lastRun) return;
    const time = (lastRun.timeMs / 1000).toFixed(3);
    let text = lastRun.blownEngine
        ? `I blew my engine in Velocity Legends! 💥🏎️`
        : `I just ran a ${time}s in Velocity Legends! Can you beat my time? 🏎️💨`;
    if (submittedGhostId) {
        const url = `${window.location.origin}/?challenge=${submittedGhostId}`;
        text += `\n\nRace my ghost: ${url}`;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success(submittedGhostId ? "Challenge Link copied!" : "Result copied!");
    } catch (err) {
      toast.error("Failed to copy result");
    }
  };
  // Prepare Chart Data
  const chartData = useMemo(() => {
    if (!lastRun) return [];
    return lastRun.telemetry.map((p) => {
      let ghostRpm: number | null = null;
      if (ghostTelemetry && ghostTelemetry.length > 0) {
        // Find closest point in ghost telemetry by time
        const closest = ghostTelemetry.reduce((prev, curr) =>
          Math.abs(curr.t - p.t) < Math.abs(prev.t - p.t) ? curr : prev
        );
        // Only map if within 200ms to avoid drawing lines for mismatched durations
        if (Math.abs(closest.t - p.t) < 200) {
            ghostRpm = closest.rpm;
        }
      }
      return {
        time: (p.t / 1000).toFixed(1),
        playerRpm: Math.round(p.rpm),
        ghostRpm: ghostRpm ? Math.round(ghostRpm) : null,
      };
    });
  }, [lastRun, ghostTelemetry]);
  if (!lastRun) return null;
  const isWin = !lastRun.blownEngine && (lastRun.grade === 'S' || lastRun.grade === 'A');
  const isTutorial = gameMode === 'TUTORIAL';
  const isBlown = lastRun.blownEngine;
  // Comparison Logic
  let comparison = null;
  if (ghostTelemetry && ghostTelemetry.length > 0 && !isBlown) {
    const ghostTime = ghostTelemetry[ghostTelemetry.length - 1].t;
    const delta = lastRun.timeMs - ghostTime;
    const isBeat = delta < 0;
    const deltaSec = (Math.abs(delta) / 1000).toFixed(3);
    comparison = {
      isBeat,
      deltaSec,
      label: isBeat ? 'WON' : 'LOST',
      color: isBeat ? 'text-green-500' : 'text-red-500',
      sign: isBeat ? '-' : '+'
    };
  }
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-black via-background to-background z-0" />
      <div className={`absolute top-0 left-0 right-0 h-1/2 opacity-20 blur-3xl ${isBlown ? 'bg-red-600' : (isWin || isTutorial ? 'bg-neon-blue' : 'bg-neon-pink')}`} />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 w-full max-w-md space-y-6"
      >
        {/* Header Grade */}
        <div className="text-center space-y-2">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-sm font-mono text-muted-foreground uppercase tracking-[0.2em]"
          >
            {isTutorial ? 'TRAINING COMPLETE' : (gameMode === 'DAILY' ? 'Daily Challenge' : 'Race Complete')}
          </motion.div>
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", bounce: 0.5, delay: 0.3 }}
            className={`text-8xl font-display font-bold italic ${isBlown ? 'text-red-600 drop-shadow-[0_0_20px_rgba(220,38,38,0.8)]' : (isWin || isTutorial ? 'text-neon-blue drop-shadow-neon-blue' : 'text-white')}`}
          >
            {isBlown ? (
                <div className="flex flex-col items-center">
                    <AlertTriangle className="w-24 h-24 text-red-600 mb-2" />
                    <span className="text-4xl">BLOWN</span>
                </div>
            ) : (
                isTutorial ? (
                <div className="flex flex-col items-center">
                    <CheckCircle className="w-24 h-24 text-neon-blue mb-2" />
                    <span className="text-4xl">PASSED</span>
                </div>
                ) : (
                lastRun.grade || 'B'
                )
            )}
          </motion.div>
        </div>
        {/* New Unlock Banner */}
        {newUnlock && (
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/50 rounded-lg p-4 flex items-center justify-center gap-3 text-yellow-500 font-bold uppercase tracking-wider shadow-[0_0_20px_rgba(234,179,8,0.2)]"
            >
                <Car className="w-6 h-6" />
                {newUnlock}
            </motion.div>
        )}
        {/* Main Stats Card */}
        <Card className="bg-black/40 border-white/10 backdrop-blur-md p-6 space-y-6">
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground uppercase">Final Time</div>
              <div className="text-3xl font-mono font-bold text-white">
                {isBlown ? 'DNF' : (lastRun.timeMs / 1000).toFixed(3)}<span className="text-sm text-muted-foreground ml-1">{!isBlown && 's'}</span>
              </div>
            </div>
            <div className="space-y-1 text-right">
              <div className="text-xs text-muted-foreground uppercase">Top Speed</div>
              <div className="text-3xl font-mono font-bold text-white">
                {Math.floor(lastRun.maxSpeed * 3.6)}<span className="text-sm text-muted-foreground ml-1">km/h</span>
              </div>
            </div>
          </div>
          {/* Comparison Block */}
          {comparison && (
            <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-white/5 rounded-lg p-3 flex items-center justify-between border border-white/5"
            >
                <div className="flex items-center gap-2">
                    <Swords className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground uppercase">VS {opponentName || 'Opponent'}</span>
                </div>
                <div className={`font-mono font-bold ${comparison.color} flex items-center gap-2`}>
                    <span className="text-xs bg-white/10 px-1.5 py-0.5 rounded">{comparison.label}</span>
                    <span>{comparison.sign}{comparison.deltaSec}s</span>
                </div>
            </motion.div>
          )}
          <div className="h-px bg-white/10" />
          {/* Telemetry Chart */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground uppercase">
                <span>RPM Analysis</span>
                <div className="flex gap-3">
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-neon-blue" /> You</span>
                    {ghostTelemetry && <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-white/50" /> Opponent</span>}
                </div>
            </div>
            <div className="h-32 w-full bg-black/20 rounded-lg border border-white/5 p-2">
                <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                    <YAxis domain={[0, 9000]} hide />
                    <XAxis dataKey="time" hide />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#111', border: '1px solid #333', fontSize: '10px' }}
                        itemStyle={{ padding: 0 }}
                        labelStyle={{ color: '#666', marginBottom: '2px' }}
                    />
                    <Line
                        type="monotone"
                        dataKey="playerRpm"
                        stroke={isBlown ? "#DC2626" : (isWin || isTutorial ? "#00F0FF" : "#FF003C")}
                        strokeWidth={2}
                        dot={false}
                        name="Your RPM"
                    />
                    {ghostTelemetry && (
                        <Line
                            type="monotone"
                            dataKey="ghostRpm"
                            stroke="rgba(255,255,255,0.5)"
                            strokeWidth={2}
                            strokeDasharray="4 4"
                            dot={false}
                            name="Opponent RPM"
                        />
                    )}
                </LineChart>
                </ResponsiveContainer>
            </div>
          </div>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-neon-blue" />
              <span className="text-sm text-gray-300">Perfect Shifts</span>
            </div>
            <span className="text-xl font-bold text-white">{lastRun.perfectShifts}</span>
          </div>
          {/* Bad Shifts */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              <span className="text-sm text-gray-300">Bad Shifts</span>
            </div>
            <span className="text-xl font-bold text-white">{lastRun.badShifts}</span>
          </div>
          {/* Submission Status */}
          <div className="flex items-center justify-center pt-2 h-8">
            {isSubmitting ? (
              <div className="flex items-center gap-2 text-xs text-neon-blue animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin" /> Saving Result...
              </div>
            ) : (
              <div className="text-xs text-green-500 font-mono">
                {isTutorial ? 'LICENSE ACQUIRED 🏁 +500 CR' : `RESULT SAVED • +${gameMode === 'DAILY' ? '200' : '100'} CR`}
              </div>
            )}
          </div>
        </Card>
        {/* Actions */}
        <div className="space-y-3">
          {isTutorial ? (
            <Button onClick={resetToMenu} className="w-full h-14 text-lg font-display italic uppercase btn-neon">
              <Home className="mr-2 w-5 h-5" />
              Enter Home
            </Button>
          ) : (
            <>
              <Button onClick={startCountdown} className="w-full h-14 text-lg font-display italic uppercase btn-neon">
                <RotateCcw className="mr-2 w-5 h-5" />
                {isBlown ? 'Try Again' : 'Race Again'}
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button onClick={resetToMenu} variant="outline" className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-white">
                  <Home className="mr-2 w-4 h-4" />
                  Home
                </Button>
                <Button onClick={handleShare} variant="outline" className="h-12 border-white/10 bg-white/5 hover:bg-white/10 text-white">
                  {submittedGhostId ? <LinkIcon className="mr-2 w-4 h-4" /> : <Share2 className="mr-2 w-4 h-4" />}
                  {submittedGhostId ? 'Challenge' : 'Share'}
                </Button>
              </div>
              {/* Watch Replay Button */}
              <Button
                onClick={() => setGameState('REPLAY')}
                variant="outline"
                className="w-full h-12 border-neon-blue/30 bg-neon-blue/5 hover:bg-neon-blue/10 text-neon-blue"
              >
                <PlayCircle className="mr-2 w-4 h-4" />
                Watch Replay
              </Button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}