import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, RotateCcw, Volume2, VolumeX, Rocket, FastForward, Activity } from 'lucide-react';

// --- Phrase Bank (30 snippets) ---
const ALL_PHRASES = [
  "const app = express();",
  "git commit -m 'initial commit'",
  "docker build -t myapp .",
  "SELECT * FROM users WHERE active = true;",
  "npm install react react-dom",
  "function fibonacci(n) { return n <= 1 ? n : fibonacci(1) + fibonacci(2); }",
  "kubectl apply -f deployment.yaml",
  "import useState from 'react'",
  "CREATE TABLE students (id SERIAL PRIMARY KEY, name TEXT NOT NULL);",
  "async function fetchData() { const res = await fetch(url); }",
  "python3 -m venv venv",
  "rm -rf node_modules package-lock.json",
  "npm run dev -- --host",
  "export default function App() { return <div>Hello</div>; }",
  "const [count, setCount] = useState(0);",
  "interface User { id: number; name: string; }",
  "Array.from({ length: 10 }, (_, i) => i);",
  "git checkout -b feature/new-game",
  "docker-compose up -d --build",
  "psql -U postgres -d my_db",
  "struct Point { x: i32, y: i32 }",
  "fn main() { println!(\"Hello World\"); }",
  "chmod +x script.sh",
  "cat package.json | grep version",
  "ssh-keygen -t ed25519 -C \"email@example.com\"",
  "pip install -r requirements.txt",
  "sudo systemctl restart nginx",
  "brew install node watchman",
  "tar -czvf archive.tar.gz folder/",
  "kill -9 $(lsof -t -i:3000)"
];

const ROUNDS_PER_GAME = 5;

export const SpeedType: React.FC<{ onScore?: (s: number) => void }> = ({ onScore }) => {
  const [phrases, setPhrases] = useState<string[]>([]);
  const [curIdx, setCurIdx] = useState(0);
  const [input, setInput] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [wpm, setWpm] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [isWon, setIsWon] = useState(false);
  const [isCountingDown, setIsCountingDown] = useState(true);
  const [countdown, setCountdown] = useState(3);
  const [isRoundEnd, setIsRoundEnd] = useState(false);
  const [roundStats, setRoundStats] = useState<{ wpm: number, acc: number, time: number }[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initGame = useCallback(() => {
    const isMobile = window.innerWidth < 768;
    const filtered = ALL_PHRASES
      .filter(p => !isMobile || p.length < 40)
      .sort(() => Math.random() - 0.5)
      .slice(0, ROUNDS_PER_GAME);
    setPhrases(filtered);
    setCurIdx(0);
    setInput("");
    setStartTime(null);
    setWpm(0);
    setAccuracy(100);
    setIsWon(false);
    setIsCountingDown(true);
    setCountdown(3);
    setIsRoundEnd(false);
    setRoundStats([]);
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Handle Countdown
  useEffect(() => {
    if (!isCountingDown) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setIsCountingDown(false);
      if (inputRef.current) inputRef.current.focus();
    }
  }, [countdown, isCountingDown]);

  // Audio helper
  const playClick = (pitch = 440) => {
    if (!soundEnabled) return;
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const grad = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    grad.gain.setValueAtTime(0.1, ctx.currentTime);
    grad.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    osc.connect(grad);
    grad.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isCountingDown || isRoundEnd || isWon) return;
    
    const val = e.target.value;
    const target = phrases[curIdx];

    // Only allow typing forward
    if (val.length < input.length) {
       setInput(val);
       return;
    }

    if (!startTime) setStartTime(Date.now());

    const lastChar = val[val.length - 1];
    const targetChar = target[val.length - 1];
    
    if (lastChar === targetChar) playClick(440);
    else playClick(220);

    setInput(val);

    // End round check
    if (val.length >= target.length) {
      endRound(val);
    }
  };

  const calculateStats = (currentInput: string, timeOverride?: number) => {
    const time = timeOverride || (startTime ? (Date.now() - startTime) / 1000 : 0);
    const words = currentInput.length / 5;
    const currentWpm = time > 0 ? Math.round((words / time) * 60) : 0;
    
    const target = phrases[curIdx];
    let correctChars = 0;
    for (let i = 0; i < currentInput.length; i++) {
       if (currentInput[i] === target[i]) correctChars++;
    }
    const currentAcc = currentInput.length > 0 ? Math.round((correctChars / currentInput.length) * 100) : 100;

    return { wpm: currentWpm, acc: currentAcc, time };
  };

  useEffect(() => {
    if (!startTime || isRoundEnd || isWon) return;
    const timer = setInterval(() => {
      const stats = calculateStats(input);
      setWpm(stats.wpm);
      setAccuracy(stats.acc);
    }, 500);
    return () => clearInterval(timer);
  }, [startTime, input, isRoundEnd, isWon]);

  const endRound = (finalInput: string) => {
    const stats = calculateStats(finalInput);
    setRoundStats(prev => [...prev, stats]);
    setIsRoundEnd(true);
    
    if (curIdx === ROUNDS_PER_GAME - 1) {
       const avgWpm = [...roundStats, stats].reduce((acc, s) => acc + s.wpm, 0) / ROUNDS_PER_GAME;
       onScore?.(Math.round(avgWpm * 10));
       setTimeout(() => setIsWon(true), 2000);
    } else {
       setTimeout(() => {
         setCurIdx(prev => prev + 1);
         setInput("");
         setStartTime(null);
         setWpm(0);
         setAccuracy(100);
         setIsRoundEnd(false);
         setIsCountingDown(true);
         setCountdown(3);
       }, 3000);
    }
  };

  const getRating = () => {
    const avgWpm = roundStats.reduce((acc, s) => acc + s.wpm, 0) / ROUNDS_PER_GAME;
    if (avgWpm >= 80) return { text: "Lightning Fast!", icon: Rocket, color: "text-orange-500" };
    if (avgWpm >= 50) return { text: "Solid Speed!", icon: FastForward, color: "text-brand-500" };
    if (avgWpm >= 30) return { text: "Getting There!", icon: Activity, color: "text-emerald-500" };
    return { text: "Practice Makes Perfect!", icon: Keyboard, color: "text-gray-500" };
  };

  if (phrases.length === 0) return null;

  const target = phrases[curIdx];
  const Rating = isWon ? getRating() : null;

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto" onClick={() => inputRef.current?.focus()}>
      {!isWon ? (
        <>
          {/* Stats Bar */}
          <div className="w-full flex justify-between items-center mb-10 px-6">
             <div className="flex flex-col">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Round</span>
                <span className="text-xl font-black text-dark dark:text-white">{curIdx + 1} of {ROUNDS_PER_GAME}</span>
             </div>
             <div className="flex gap-8">
                <div className="flex flex-col items-center">
                   <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">WPM</span>
                   <motion.span key={wpm} initial={{ scale: 1.2 }} animate={{ scale: 1 }} className="text-2xl font-black text-brand-500">{wpm}</motion.span>
                </div>
                <div className="flex flex-col items-center">
                   <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Accuracy</span>
                   <span className="text-2xl font-black text-emerald-500">{accuracy}%</span>
                </div>
             </div>
             <button 
               onClick={(e) => { e.stopPropagation(); setSoundEnabled(!soundEnabled); }}
               className="p-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-brand-500 hover:text-white transition-all"
             >
                {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
             </button>
          </div>

          {/* Typing Area */}
          <div className="w-full relative bg-white/50 dark:bg-gray-900/50 backdrop-blur-xl rounded-[2.5rem] p-10 border border-white/20 shadow-2xl min-h-[220px] flex items-center justify-center">
             <AnimatePresence mode="wait">
                {isCountingDown ? (
                   <motion.div
                     key="countdown"
                     initial={{ scale: 0, opacity: 0 }}
                     animate={{ scale: 1, opacity: 1 }}
                     exit={{ scale: 2, opacity: 0 }}
                     className="text-8xl font-black text-brand-500"
                   >
                      {countdown}
                   </motion.div>
                ) : (
                   <motion.div
                     key="typing"
                     initial={{ opacity: 0 }}
                     animate={{ opacity: 1 }}
                     className="relative w-full text-center"
                   >
                      <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={handleInput}
                        className="opacity-0 absolute inset-0 cursor-default"
                        autoFocus
                        disabled={isRoundEnd}
                      />
                      
                      <div className="font-mono text-xl md:text-2xl leading-relaxed tracking-wider break-all md:break-normal max-w-full">
                         {target.split('').map((char, i) => {
                            let color = "text-gray-400 dark:text-gray-600";
                            let underline = "";
                            if (i < input.length) {
                               if (input[i] === char) color = "text-emerald-500";
                               else {
                                 color = "text-red-500";
                                 underline = "border-b-2 border-red-500/50";
                               }
                            }
                            const isCursor = i === input.length;

                            return (
                               <span key={i} className={`relative ${color} ${underline}`}>
                                  {isCursor && (
                                     <motion.span
                                       animate={{ opacity: [1, 0, 1] }}
                                       transition={{ repeat: Infinity, duration: 0.8 }}
                                       className="absolute -left-[1px] top-0 bottom-0 w-0.5 bg-brand-500"
                                     />
                                  )}
                                  {char}
                               </span>
                            );
                         })}
                         {input.length === target.length && (
                             <motion.span
                               animate={{ opacity: [1, 0, 1] }}
                               transition={{ repeat: Infinity, duration: 0.8 }}
                               className="absolute w-0.5 h-6 bg-brand-500 ml-0.5"
                             />
                         )}
                      </div>

                      {isRoundEnd && (
                         <motion.div
                           initial={{ opacity: 0, y: 10 }}
                           animate={{ opacity: 1, y: 0 }}
                           className="absolute -bottom-16 left-0 right-0 text-center text-sm font-bold text-emerald-500"
                         >
                            Perfect! Next phrase coming up...
                         </motion.div>
                      )}
                      
                      {!startTime && !isCountingDown && (
                         <div className="absolute -bottom-10 left-0 right-0 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest animate-pulse">
                            Start typing to begin...
                         </div>
                      )}
                   </motion.div>
                )}
             </AnimatePresence>
          </div>

          <div className="mt-12 text-center text-xs text-gray-400 font-medium">
             Focus the area to type • Press keys as shown
          </div>
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white dark:bg-gray-950 rounded-[2.5rem] p-12 border border-brand-500/20 shadow-2xl flex flex-col items-center text-center"
        >
          <div className="w-24 h-24 rounded-full bg-brand-500/10 flex items-center justify-center mb-8">
             {Rating && <Rating.icon className={Rating.color} size={48} />}
          </div>
          
          <h2 className="text-4xl font-black text-dark dark:text-white mb-2">{Rating?.text}</h2>
          <p className="text-gray-500 font-medium mb-12">Total Performance Summary</p>

          <div className="grid grid-cols-2 gap-12 w-full mb-12">
             <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-3xl">
                <div className="text-[10px] uppercase font-bold text-gray-400 mb-2 tracking-widest">Average WPM</div>
                <div className="text-4xl font-black text-brand-500">
                   {Math.round(roundStats.reduce((acc, s) => acc + s.wpm, 0) / ROUNDS_PER_GAME)}
                </div>
             </div>
             <div className="p-6 bg-gray-50 dark:bg-gray-900 rounded-3xl">
                <div className="text-[10px] uppercase font-bold text-gray-400 mb-2 tracking-widest">Overall Accuracy</div>
                <div className="text-4xl font-black text-emerald-500">
                   {Math.round(roundStats.reduce((acc, s) => acc + s.acc, 0) / ROUNDS_PER_GAME)}%
                </div>
             </div>
          </div>

          <button
            onClick={initGame}
            className="w-full flex items-center justify-center gap-2 px-8 py-5 bg-brand-500 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/25 hover:bg-brand-600 transition-all active:scale-95"
          >
            <RotateCcw size={22} />
            Reset Challenge
          </button>
        </motion.div>
      )}
    </div>
  );
};
