import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Zap, Star } from 'lucide-react';

// --- Constants ---
const TECH_EMOJIS = ['💻', '⌨', '🚀', '📱', '⚙', '🔍', '💡', '🎯', '🧩', '🤖'];

interface Card {
  id: number;
  emoji: string;
  isFlipped: boolean;
  isMatched: boolean;
}

interface EmojiMemoryProps {
  onScore?: (score: number) => void;
}

export const EmojiMemory: React.FC<EmojiMemoryProps> = ({ onScore }) => {
  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [gridSize, setGridSize] = useState({ rows: 4, cols: 4 }); // Desktop default

  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const isProcessingRef = useRef<boolean>(false);

  // Initialize game
  const initGame = useCallback((_e?: any) => {
    const isMobile = window.innerWidth < 768;
    const rows = 4;
    const cols = isMobile ? 3 : 4;
    const totalCards = rows * cols;
    const pairsCount = totalCards / 2;
    
    setGridSize({ rows, cols });
    isProcessingRef.current = false;
    
    // Pick emojis and shuffle
    const shuffledEmojis = [...TECH_EMOJIS]
      .sort(() => Math.random() - 0.5)
      .slice(0, pairsCount);
      
    const gameCards = [...shuffledEmojis, ...shuffledEmojis]
      .sort(() => Math.random() - 0.5)
      .map((emoji, index) => ({
        id: index,
        emoji,
        isFlipped: false,
        isMatched: false,
      }));
      
    setCards(gameCards);
    setFlippedIds([]);
    setMoves(0);
    setMatches(0);
    setElapsedTime(0);
    setIsGameStarted(false);
    setIsWon(false);
    startTimeRef.current = 0;
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
  }, []);

  useEffect(() => {
    initGame();
    window.addEventListener('resize', initGame);
    return () => {
      window.removeEventListener('resize', initGame);
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, [initGame]);

  // Timer logic using requestAnimationFrame
  const updateTimer = useCallback((timestamp: number) => {
    if (!startTimeRef.current) startTimeRef.current = timestamp;
    const delta = Math.floor((timestamp - startTimeRef.current) / 1000);
    setElapsedTime(delta);
    timerRef.current = requestAnimationFrame(updateTimer);
  }, []);

  // Handle card click
  const handleCardClick = (id: number) => {
    if (isWon || isProcessingRef.current || cards[id].isFlipped || cards[id].isMatched) return;

    if (!isGameStarted) {
      setIsGameStarted(true);
      timerRef.current = requestAnimationFrame(updateTimer);
    }

    setCards(prev => {
      const next = [...prev];
      next[id] = { ...next[id], isFlipped: true };
      return next;
    });
    
    setFlippedIds(prev => {
      const next = [...prev, id];
      if (next.length === 2) {
        isProcessingRef.current = true;
      }
      return next;
    });
  };

  // Match check logic
  useEffect(() => {
    if (flippedIds.length === 2 && isProcessingRef.current) {
      setMoves(m => m + 1);
      const [id1, id2] = flippedIds;
      
      if (cards[id1].emoji === cards[id2].emoji) {
        // MATCH
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            c.id === id1 || c.id === id2 ? { ...c, isMatched: true, isFlipped: true } : c
          ));
          setMatches(m => m + 1);
          setFlippedIds([]);
          isProcessingRef.current = false;
          onScore?.(100);
        }, 500);
      } else {
        // NO MATCH
        setTimeout(() => {
          setCards(prev => prev.map(c => 
            c.id === id1 || c.id === id2 ? { ...c, isFlipped: false } : c
          ));
          setFlippedIds([]);
          isProcessingRef.current = false;
        }, 800);
      }
    }
  }, [flippedIds, cards, onScore]);

  // Win condition check
  useEffect(() => {
    const totalPairs = (gridSize.rows * gridSize.cols) / 2;
    if (matches > 0 && matches === totalPairs) {
      setIsWon(true);
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    }
  }, [matches, gridSize]);

  // Format time (0:00)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Stats Header */}
      <div className="flex gap-8 mb-8">
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Moves</span>
          <motion.span key={moves} initial={{ scale: 1.5, color: '#5A48D5' }} animate={{ scale: 1, color: '#9CA3AF' }} className="text-xl font-black">
            {moves}
          </motion.span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Pairs</span>
          <span className="text-xl font-black text-gray-400">
            <span className="text-emerald-500">{matches}</span>/{(gridSize.rows * gridSize.cols) / 2}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Time</span>
          <span className="text-xl font-black text-gray-400">{formatTime(elapsedTime)}</span>
        </div>
      </div>

      {/* Game Grid */}
      <div 
        className="grid gap-3 p-4 bg-white/50 dark:bg-gray-900/50 rounded-[2rem] border border-white/20 backdrop-blur-md relative"
        style={{ 
          gridTemplateColumns: `repeat(${gridSize.cols}, minmax(0, 1fr))`,
          perspective: '1000px'
        }}
      >
        {cards.map((card, index) => (
          <motion.button
            key={card.id}
            onClick={() => handleCardClick(card.id)}
            className="relative w-[60px] h-[60px] md:w-[80px] md:h-[80px] cursor-pointer outline-none focus-visible:ring-4 ring-brand-500 rounded-2xl"
            initial={false}
            animate={{ 
                rotateY: card.isFlipped || card.isMatched ? 180 : 0,
                scale: card.isMatched ? [1, 1.1, 1] : 1,
            }}
            transition={{ 
                rotateY: { type: 'spring', stiffness: 260, damping: 20 },
                scale: { duration: 0.3 }
            }}
            style={{ transformStyle: 'preserve-3d' }}
            aria-label={`Card ${index + 1}: ${card.isMatched ? card.emoji + ' matched' : (card.isFlipped ? card.emoji : 'hidden')}`}
          >
            {/* Card Back */}
            <div 
              className={`absolute inset-0 flex items-center justify-center bg-gray-200 dark:bg-gray-800 rounded-2xl border-2 border-gray-300 dark:border-gray-700 shadow-lg ${card.isFlipped || card.isMatched ? 'pointer-events-none' : 'opacity-100'}`}
              style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            >
              <span className="text-2xl font-black text-gray-400 dark:text-gray-500">?</span>
            </div>

            {/* Card Front */}
            <div 
              className={`absolute inset-0 flex items-center justify-center bg-white dark:bg-gray-900 rounded-2xl border-2 shadow-lg ${card.isMatched ? 'border-emerald-500 shadow-emerald-500/20' : 'border-gray-200 dark:border-gray-700'}`}
              style={{ 
                transform: 'rotateY(180deg)', 
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden'
              }}
            >
              <span className="text-3xl md:text-4xl">{card.emoji}</span>
            </div>

            {/* Match Glow */}
            <AnimatePresence>
              {card.isMatched && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1.2 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-emerald-500/20 rounded-2xl blur-xl z-[-1]"
                />
              )}
            </AnimatePresence>
          </motion.button>
        ))}

        {/* Win Overlay */}
        <AnimatePresence>
          {isWon && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-white/90 dark:bg-gray-950/90 backdrop-blur-xl z-50 flex flex-col items-center justify-center rounded-[2rem] border border-emerald-500/30"
            >
              <div className="flex gap-2 mb-4">
                 {[1, 2, 3].map(i => (
                    <motion.div
                      key={i}
                      animate={{ 
                        scale: [1, 1.2, 1],
                        rotate: [0, 10, -10, 0]
                      }}
                      transition={{ repeat: Infinity, duration: 2, delay: i * 0.2 }}
                    >
                      <Star className="text-amber-500 fill-amber-500" size={32} />
                    </motion.div>
                 ))}
              </div>
              <h3 className="text-3xl font-black text-dark dark:text-white mb-2">Masterful!</h3>
              <p className="text-gray-500 font-medium mb-8">Match all in {moves} moves • {formatTime(elapsedTime)}</p>
              
              <button
                onClick={initGame}
                className="flex items-center gap-2 px-8 py-4 bg-brand-500 text-white rounded-2xl font-bold shadow-xl shadow-brand-500/25 hover:bg-brand-600 transition-all active:scale-95"
              >
                <RotateCcw size={20} />
                Play Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Wave Animation helper (Visual only metadata) */}
      <div className="mt-8 flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
         <Zap size={14} className="text-brand-500" />
         Tech Memory Challenge
      </div>
    </div>
  );
};
