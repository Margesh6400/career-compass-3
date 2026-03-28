import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Trophy, RotateCcw, Star, ThumbsUp, BookOpen, Flame } from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Question Bank (30 questions) ---
const ALL_QUESTIONS = [
  { q: "What year was Python first released?", options: ["1989", "1991", "1995", "2000"], correct: 1 },
  { q: "What does this output?", code: "console.log(typeof null)", options: ["'null'", "'undefined'", "'object'", "'boolean'"], correct: 2 },
  { q: "What does API stand for?", options: ["Application Program Integration", "Advanced Programming Interface", "Application Programming Interface", "Automated Protocol Interface"], correct: 2 },
  { q: "Who created JavaScript?", options: ["Brendan Eich", "James Gosling", "Guido van Rossum", "Bjarne Stroustrup"], correct: 0 },
  { q: "Which language was named after a coffee?", options: ["Mocha", "Espresso", "Java", "Latte"], correct: 2 },
  { q: "What is the time complexity of binary search?", options: ["O(n)", "O(n log n)", "O(log n)", "O(1)"], correct: 2 },
  { q: "What does HTML stand for?", options: ["Hyper Text Markup Language", "High Tech Modern Language", "Hyperlink and Text Management", "Home Tool Markup Language"], correct: 0 },
  { q: "In Git, which command is used to save changes locally?", options: ["git push", "git commit", "git save", "git upload"], correct: 1 },
  { q: "Which CSS property is used to change text color?", options: ["font-color", "text-style", "color", "background-color"], correct: 2 },
  { q: "What does JSON stand for?", options: ["Java Standard Object Notation", "JavaScript Object Notation", "JavaScript Online Network", "Java Serialized Object Nodes"], correct: 1 },
  { q: "What is the result of 2 + '2' in JavaScript?", options: ["4", "22", "NaN", "Error"], correct: 1 },
  { q: "Which tag is used for an image in HTML?", options: ["<picture>", "<img>", "<src>", "<icon>"], correct: 1 },
  { q: "What is the default port for HTTP?", options: ["443", "8080", "80", "21"], correct: 2 },
  { q: "Which company developed the Go language?", options: ["Microsoft", "Facebook", "Google", "Apple"], correct: 2 },
  { q: "What does SQL stand for?", options: ["Simple Query Language", "Structured Query Language", "Server Queue Logic", "Standard Quick Link"], correct: 1 },
  { q: "Which operator is used for strict equality in JS?", options: ["==", "=", "===", "!=="], correct: 2 },
  { q: "What is 'Hoisting' in JavaScript?", options: ["Moving declarations to top", "Lifting weights", "A CSS animation", "Server deployment"], correct: 0 },
  { q: "Which of these is NOT a JS framework/library?", options: ["React", "Angular", "Vue", "Django"], correct: 3 },
  { q: "What was the first version of the web called?", options: ["Web 1.0", "Web Alpha", "Net 1", "Arpanet"], correct: 0 },
  { q: "Which HTTP status code means 'Not Found'?", options: ["200", "404", "500", "403"], correct: 1 },
  { q: "What does CSS 'z-index' control?", options: ["Zoom level", "Opacity", "Stacking order", "Size"], correct: 2 },
  { q: "In Python, which keyword is used to define a function?", options: ["func", "define", "def", "function"], correct: 2 },
  { q: "Which symbol is used for ID selectors in CSS?", options: [".", "#", "*", "@"], correct: 1 },
  { q: "What is the main purpose of Docker?", options: ["Web hosting", "Containerization", "Code editing", "Database design"], correct: 1 },
  { q: "What does 'npm' stand for?", options: ["New Package Manager", "Node Package Manager", "Network Protocol Method", "Node Project Manager"], correct: 1 },
  { q: "Which language is used for iOS apps (primary)?", options: ["Java", "Swift", "C#", "Ruby"], correct: 1 },
  { q: "What does SaaS stand for?", options: ["Software as a Service", "System as a Server", "Secure as a Service", "System and a Software"], correct: 0 },
  { q: "Which HTML attribute links to an external CSS?", options: ["href", "src", "link", "rel"], correct: 0 },
  { q: "What is a 'Boolean' in programming?", options: ["A decimal number", "A string of text", "A true/false value", "An array"], correct: 2 },
  { q: "Who is the primary maintainer of Linux?", options: ["Bill Gates", "Linus Torvalds", "Steve Jobs", "Mark Zuckerberg"], correct: 1 },
];

const QUESTIONS_PER_GAME = 15;
const TIME_PER_QUESTION = 10;

export const CodeTrivia: React.FC<{ onScore?: (s: number) => void }> = ({ onScore }) => {
  const [questions, setQuestions] = useState<typeof ALL_QUESTIONS>([]);
  const [curIdx, setCurIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [selected, setSelected] = useState<number | null>(null);
  const [isWon, setIsWon] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stats, setStats] = useState({ correct: 0, wrong: 0, timedOut: 0 });

  const timerRef = useRef<any>(null);
  const startTimeRef = useRef<number>(0);

  const initGame = useCallback(() => {
    const shuffled = [...ALL_QUESTIONS]
      .sort(() => Math.random() - 0.5)
      .slice(0, QUESTIONS_PER_GAME);
    setQuestions(shuffled);
    setCurIdx(0);
    setScore(0);
    setTimeLeft(TIME_PER_QUESTION);
    setSelected(null);
    setIsWon(false);
    setIsProcessing(false);
    setStats({ correct: 0, wrong: 0, timedOut: 0 });
    startTimeRef.current = Date.now();
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Timer logic
  useEffect(() => {
    if (isWon || isProcessing) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0) {
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [curIdx, isWon, isProcessing]);

  const handleTimeout = () => {
    clearInterval(timerRef.current);
    setIsProcessing(true);
    setStats(s => ({ ...s, timedOut: s.timedOut + 1 }));
    setSelected(-1); // Mark as timed out
    
    setTimeout(() => {
      advanceQuestion();
    }, 1500);
  };

  const handleSelect = (idx: number) => {
    if (selected !== null || isProcessing) return;
    
    clearInterval(timerRef.current);
    setIsProcessing(true);
    setSelected(idx);

    const isCorrect = idx === questions[curIdx].correct;
    const timeTaken = TIME_PER_QUESTION - timeLeft;

    if (isCorrect) {
      const speedBonus = timeTaken <= 3 ? 5 : 0;
      const points = 10 + speedBonus;
      setScore(s => s + points);
      setStats(s => ({ ...s, correct: s.correct + 1 }));
      onScore?.(points);
      
      // Mini confetti
      confetti({
        particleCount: 50,
        spread: 40,
        origin: { y: 0.7 },
        colors: ['#10B981', '#34D399']
      });
    } else {
      setStats(s => ({ ...s, wrong: s.wrong + 1 }));
    }

    setTimeout(() => {
      advanceQuestion();
    }, 1500);
  };

  const advanceQuestion = () => {
    if (curIdx < QUESTIONS_PER_GAME - 1) {
      setCurIdx(prev => prev + 1);
      setTimeLeft(TIME_PER_QUESTION);
      setSelected(null);
      setIsProcessing(false);
      startTimeRef.current = Date.now();
    } else {
      setIsWon(true);
    }
  };

  const getRating = () => {
    const s = score;
    if (s >= 180) return { text: "Tech Genius!", icon: Flame, color: "text-orange-500" };
    if (s >= 120) return { text: "Well Done!", icon: Star, color: "text-amber-500" };
    if (s >= 60) return { text: "Good Try!", icon: ThumbsUp, color: "text-blue-500" };
    return { text: "Keep Learning!", icon: BookOpen, color: "text-gray-500" };
  };

  if (questions.length === 0) return null;

  const currentQ = questions[curIdx];
  const Rating = getRating();

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto">
      <AnimatePresence mode="wait">
        {!isWon ? (
          <motion.div
            key={curIdx}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            className="w-full bg-white/50 dark:bg-gray-900/50 backdrop-blur-xl rounded-[2.5rem] p-8 border border-white/20 shadow-2xl relative overflow-hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-10">
              <span className="px-4 py-1.5 rounded-full bg-brand-500/10 text-brand-500 font-black text-xs uppercase tracking-widest">
                Q{curIdx + 1} of {QUESTIONS_PER_GAME}
              </span>
              
              {/* Circular Timer */}
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="24" cy="24" r="20"
                    fill="none" strokeWidth="4"
                    className="stroke-gray-100 dark:stroke-gray-800"
                  />
                  <motion.circle
                    cx="24" cy="24" r="20"
                    fill="none" strokeWidth="4"
                    strokeDasharray="126"
                    animate={{ strokeDashoffset: 126 - (126 * timeLeft) / TIME_PER_QUESTION }}
                    className={timeLeft < 3 ? "stroke-red-500" : "stroke-brand-500"}
                  />
                </svg>
                <span className={`absolute text-sm font-black ${timeLeft < 3 ? "text-red-500" : "text-gray-500"}`}>
                  {timeLeft}
                </span>
                {timeLeft < 3 && timeLeft > 0 && (
                   <motion.div 
                     animate={{ scale: [1, 1.2, 1] }} 
                     transition={{ repeat: Infinity, duration: 0.5 }}
                     className="absolute inset-0 rounded-full bg-red-500/10"
                   />
                )}
              </div>
            </div>

            {/* Question */}
            <div className="text-center mb-10">
               <h3 className="text-xl md:text-2xl font-bold text-dark dark:text-white leading-relaxed mb-6">
                  {currentQ.q}
               </h3>
               {currentQ.code && (
                  <div className="font-mono bg-gray-900 border border-gray-800 text-emerald-400 rounded-2xl p-4 text-sm text-left shadow-inner mb-6">
                     <code>{currentQ.code}</code>
                  </div>
               )}
            </div>

            {/* Options */}
            <div className="space-y-4">
              {currentQ.options.map((opt, i) => {
                const isCorrect = i === currentQ.correct;
                const isSelected = selected === i;
                const showResult = selected !== null;
                
                let btnClass = "bg-white/60 dark:bg-gray-800/60 border-gray-100 dark:border-gray-700 hover:border-brand-500 text-gray-700 dark:text-gray-300";
                if (showResult) {
                  if (isCorrect) btnClass = "bg-emerald-500 text-white border-emerald-500 shadow-xl shadow-emerald-500/20";
                  else if (isSelected) btnClass = "bg-red-500 text-white border-red-500 shadow-xl shadow-red-500/20";
                }

                return (
                  <motion.button
                    key={i}
                    onClick={() => handleSelect(i)}
                    disabled={showResult}
                    whileHover={!showResult ? { scale: 1.02, x: 5 } : {}}
                    whileTap={!showResult ? { scale: 0.98 } : {}}
                    animate={isSelected && !isCorrect ? { x: [0, -5, 5, -5, 5, 0] } : {}}
                    className={`w-full p-5 rounded-2xl border-2 text-left font-bold transition-all flex items-center justify-between group ${btnClass}`}
                  >
                    <span>{opt}</span>
                    {showResult && (
                      <span className="transition-all">
                        {isCorrect ? <Check size={20} /> : isSelected ? <X size={20} /> : null}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Floating Score */}
            <div className="absolute top-2 right-2 opacity-5 pointer-events-none">
                <Trophy size={100} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white dark:bg-gray-950 rounded-[2.5rem] p-10 border border-emerald-500/20 shadow-2xl flex flex-col items-center text-center"
          >
            <div className="w-20 h-20 rounded-full bg-gray-50 dark:bg-gray-900 flex items-center justify-center mb-6">
               <Rating.icon className={`${Rating.color}`} size={40} />
            </div>
            
            <h2 className="text-4xl font-black text-dark dark:text-white mb-2">{Rating.text}</h2>
            <div className="flex items-center gap-2 mb-8">
               <motion.span 
                 initial={{ scale: 0 }}
                 animate={{ scale: 1 }}
                 className="text-5xl font-black text-brand-500"
               >
                 {score}
               </motion.span>
               <span className="text-gray-400 font-bold text-xl mt-3">/ {QUESTIONS_PER_GAME * 15}</span>
            </div>

            <div className="grid grid-cols-3 gap-8 w-full mb-10">
               <div>
                  <div className="text-emerald-500 font-black text-2xl">{stats.correct}</div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Correct</div>
               </div>
               <div>
                  <div className="text-red-500 font-black text-2xl">{stats.wrong}</div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Wrong</div>
               </div>
               <div>
                  <div className="text-gray-500 font-black text-2xl">{stats.timedOut}</div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Timeouts</div>
               </div>
            </div>

            <button
              onClick={initGame}
              className="w-full flex items-center justify-center gap-2 px-8 py-5 bg-brand-500 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/25 hover:bg-brand-600 transition-all active:scale-95"
            >
              <RotateCcw size={20} />
              Try for Perfect Score
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Running Score Footer */}
    </div>
  );
};
