import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, LayoutGrid, Calendar, CheckCircle, Loader2, Clock, AlertTriangle, SkipForward } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { EmojiMemory } from './games/EmojiMemory';
import { CodeTrivia } from './games/CodeTrivia';
import { SpeedType } from './games/SpeedType';

interface ScheduleLoaderProps {
  wizardData: any;
  onComplete: (planId: string) => void;
  onError: (error: string) => void;
  onRetry: () => void;
}

const STAGES = [
  { id: 'analyzing', label: 'Analyzing your profile', icon: User },
  { id: 'structuring', label: 'Designing structure', icon: LayoutGrid },
  { id: 'generating', label: 'Creating topics', icon: Calendar },
  { id: 'complete', label: 'Ready!', icon: CheckCircle },
];

const FUN_FACTS = [
  "JavaScript was created in just 10 days by Brendan Eich.",
  "The first computer bug was an actual moth found in a relay.",
  "Python is named after Monty Python, not the snake.",
  "The average developer mass-produces about 100 lines of code per day.",
  "Git was created by Linus Torvalds in just 2 weeks.",
  "Consistency beats intensity — 30 min daily > 5 hours on weekends.",
  "The first website ever made is still online at info.cern.ch.",
  "TypeScript was released by Microsoft in 2012.",
  "Docker was originally called dotCloud before pivoting.",
  "React was first deployed on Facebook's News Feed in 2011.",
];

const GAMES = [
  { id: 'emoji', label: 'Emoji Memory', component: EmojiMemory },
  { id: 'trivia', label: 'Code Trivia', component: CodeTrivia },
  { id: 'typing', label: 'Speed Type', component: SpeedType },
];

export const ScheduleLoader: React.FC<ScheduleLoaderProps> = ({ wizardData, onComplete, onError, onRetry }) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  
  // Core state
  const [currentStage, setCurrentStage] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [attemptInfo, setAttemptInfo] = useState<string>('');
  
  // Timer state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<number | null>(null);
  
  // Escape hatch state
  const [showSkipButton, setShowSkipButton] = useState(false);
  const skipTimerRef = useRef<number | null>(null);
  const hardTimeoutRef = useRef<number | null>(null);
  
  // Game state
  const [selectedGame, setSelectedGame] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  
  // Fun fact state
  const [factIndex, setFactIndex] = useState(0);

  // ─── LIVE ELAPSED TIMER ───
  useEffect(() => {
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // ─── ROTATING FUN FACTS ───
  useEffect(() => {
    const factTimer = setInterval(() => {
      setFactIndex(prev => (prev + 1) % FUN_FACTS.length);
    }, 6000);
    return () => clearInterval(factTimer);
  }, []);

  // ─── SKIP BUTTON (shows after 15s) ───
  useEffect(() => {
    skipTimerRef.current = window.setTimeout(() => {
      if (!isComplete) setShowSkipButton(true);
    }, 15000);
    return () => { if (skipTimerRef.current) clearTimeout(skipTimerRef.current); };
  }, [isComplete]);

  // ─── HARD TIMEOUT (force redirect after 45s) ───
  useEffect(() => {
    hardTimeoutRef.current = window.setTimeout(() => {
      if (!isComplete) {
        console.warn('Hard timeout: forcing skip');
        handleForceSkip();
      }
    }, 45000);
    return () => { if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current); };
  }, [isComplete]);

  // ─── CLEAR TIMEOUTS ON COMPLETION ───
  useEffect(() => {
    if (isComplete) {
      if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
      if (hardTimeoutRef.current) clearTimeout(hardTimeoutRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [isComplete]);

  // ─── FORMAT TIME DISPLAY ───
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const estimatedTotal = 12;
  const estimatedRemaining = Math.max(0, estimatedTotal - elapsedSeconds);

  // ─── FORCE SKIP HANDLER ───
  const handleForceSkip = useCallback(async () => {
    try {
      const { data: plan } = await supabase
        .from('learning_plans')
        .select('id')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (plan?.id) {
        navigate('/dashboard');
      } else {
        setError('Generation timed out. No plan was saved.');
      }
    } catch {
      setError('Could not check plan status. Please try again.');
    }
  }, [user, navigate]);

  // ─── MAIN API CALL ───
  useEffect(() => {
    let active = true;
    async function generate() {
      try {
        setCurrentStage(0); // Analyzing

        // Debug: log auth state and payload before calling edge function
        const { data: { session } } = await supabase.auth.getSession();
        console.log('[ScheduleLoader] === DEBUG INFO ===');
        console.log('[ScheduleLoader] Session exists:', !!session);
        console.log('[ScheduleLoader] Access token (first 20 chars):', session?.access_token?.substring(0, 20));
        console.log('[ScheduleLoader] Token expires at:', session?.expires_at ? new Date(session.expires_at * 1000).toISOString() : 'N/A');
        console.log('[ScheduleLoader] Token expired?', session?.expires_at ? Date.now() > session.expires_at * 1000 : 'no session');
        console.log('[ScheduleLoader] User ID from session:', session?.user?.id);
        console.log('[ScheduleLoader] wizardData.userId:', wizardData?.userId);
        console.log('[ScheduleLoader] Supabase URL:', (supabase as any).supabaseUrl);
        console.log('[ScheduleLoader] =================');

        const { data, error: fnError } = await supabase.functions.invoke('generate-skeleton', {
          body: wizardData,
        });

        console.log('[ScheduleLoader] Response - data:', data, 'error:', fnError);

        if (!active) return;

        setCurrentStage(1); // Structuring

        if (fnError) {
          console.error('[ScheduleLoader] Edge Function Error Object:', fnError);
          console.error('[ScheduleLoader] Error type:', fnError.constructor?.name);
          console.error('[ScheduleLoader] Error message:', fnError.message);

          // Try to read full response body
          const context = (fnError as any).context;
          let detailedMsg = fnError.message;

          if (context) {
            console.error('[ScheduleLoader] Response status:', context.status);
            console.error('[ScheduleLoader] Response headers:', Object.fromEntries?.(context.headers?.entries?.() || []));
            try {
              const response = context.clone ? context.clone() : context;
              const errorBody = await response.json();
              console.error('[ScheduleLoader] Response body (JSON):', errorBody);
              if (errorBody?.error) detailedMsg = errorBody.error;
              else if (errorBody?.message) detailedMsg = errorBody.message;
              else if (errorBody?.msg) detailedMsg = errorBody.msg;
            } catch (e) {
              try {
                const text = await context.text();
                console.error('[ScheduleLoader] Response body (text):', text);
                detailedMsg = `Server Error: ${text.substring(0, 200)}`;
              } catch (e2) {
                console.error('[ScheduleLoader] Could not read response body');
                detailedMsg = `Connection Error (${context.status || '?'}): Could not read response`;
              }
            }
          }
          throw new Error(detailedMsg);
        }

        if (!data?.success) throw new Error(data?.error || 'Generation failed');

        setCurrentStage(2); // Generating
        setPlanId(data.planId);
        setAttemptInfo(data.attempt || '');
        
        await new Promise(r => setTimeout(r, 800));
        
        if (!active) return;
        setCurrentStage(3); // Complete
        setIsComplete(true);
        
        setTimeout(() => {
          if (active) onComplete(data.planId);
        }, 2000);
      } catch (err: any) {
        if (active) {
          console.error('Generation Detail:', err);
          let errMsg = err.message || 'Something went wrong';
          
          if (errMsg.includes('environment variables are missing')) {
            errMsg = 'Configuration Error: Supabase environment variables are missing. Please ensure your .env file is correct and restart your dev server.';
          } else if (errMsg.includes('Failed to send a request')) {
            errMsg = 'Connection Error: Failed to reach the generation service. Please check your internet connection or ensure your Supabase Edge Functions are deployed.';
          } else if (errMsg.includes('Authorization') || errMsg.includes('Unauthorized')) {
            errMsg = 'Authentication required. Please sign in to generate your personalized schedule.';
          } else if (errMsg.includes('Gemini') || errMsg.includes('JSON')) {
             errMsg = 'The AI is currently busy or returned an invalid format. Please try again in a moment.';
          }

          setError(errMsg);
          onError(errMsg);
        }
      }
    }
    generate();
    return () => { active = false; };
  }, [wizardData, onComplete]);

  return (
    <div className="fixed inset-0 z-[100] bg-gray-950 flex flex-col overflow-hidden">
      {/* TOP: Progress Section */}
      <div className="flex-shrink-0 px-6 pt-12 pb-6 border-b border-gray-800/50">
        <div className="max-w-xl mx-auto">
          {/* Timer */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-gray-400" />
              <span className="text-3xl font-mono font-bold text-white tracking-wider">
                {formatTime(elapsedSeconds)}
              </span>
            </div>
            {!isComplete && !error && (
              <p className="text-sm text-gray-400 font-medium">
                {estimatedRemaining > 0
                  ? `Estimated: ~${formatTime(estimatedRemaining)} remaining`
                  : 'Finalizing your roadmap...'}
              </p>
            )}
          </div>

          {/* Stage indicators */}
          <div className="flex items-center justify-between gap-4 mb-8">
            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isActive = idx === currentStage && !isComplete;
              const isDone = idx < currentStage || isComplete;
              
              return (
                <div key={stage.id} className="flex flex-col items-center gap-3 relative flex-1">
                   {/* Connector Line */}
                   {idx < STAGES.length - 1 && (
                     <div className="absolute top-6 left-[60%] right-[-40%] h-[2px] bg-gray-800">
                        <motion.div 
                          className="h-full bg-green-500"
                          initial={{ width: 0 }}
                          animate={{ width: isDone ? '100%' : '0%' }}
                        />
                     </div>
                   )}

                  <motion.div
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-2 z-10 transition-colors shadow-2xl ${
                      isDone ? 'bg-green-500 border-green-500' : 
                      isActive ? 'border-brand-500 bg-brand-500/20 shadow-brand-500/20' : 
                      'border-gray-700 bg-gray-800 text-gray-500'
                    }`}
                    animate={isActive ? { scale: [1, 1.1, 1] } : {}}
                    transition={isActive ? { repeat: Infinity, duration: 1.5 } : {}}
                  >
                    {isDone ? (
                      <CheckCircle className="w-6 h-6 text-white" />
                    ) : isActive ? (
                      <Loader2 className="w-6 h-6 text-brand-400 animate-spin" />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </motion.div>
                  <span className={`text-[10px] md:text-xs font-bold text-center tracking-tight transition-colors ${
                    isDone ? 'text-green-400' : isActive ? 'text-white font-black' : 'text-gray-500'
                  }`}>
                    {stage.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-brand-500 to-green-500"
              initial={{ width: '0%' }}
              animate={{ width: isComplete ? '100%' : `${((currentStage / (STAGES.length - 1)) * 100)}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>

          {/* Fun fact */}
          {!isComplete && !error && (
            <AnimatePresence mode="wait">
              <motion.p
                key={factIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-center text-xs text-gray-500 mt-4 h-4 font-medium"
              >
                {FUN_FACTS[factIndex]}
              </motion.p>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* CENTER AREA: GAMES / COMPLETION / ERROR */}
      <div className="flex-1 overflow-auto bg-gray-900/40 custom-scrollbar">
        {isComplete ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="h-full flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="w-24 h-24 rounded-full bg-green-500 flex items-center justify-center mb-6 shadow-2xl shadow-green-500/30">
              <CheckCircle className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-3xl font-black text-white mb-2 font-display">Your journey begins!</h2>
            <p className="text-gray-400 mb-2 max-w-sm">
              We've mapped out your path to {wizardData.courseName} mastery in {formatTime(elapsedSeconds)}.
            </p>
            {attemptInfo && attemptInfo !== 'tier1' && (
              <p className="text-gray-500 text-xs mb-6 italic">
                Basic curriculum generated. Rich content (videos/docs) loading in background.
              </p>
            )}
            <div className="mb-8 flex items-center gap-2 px-4 py-2 bg-brand-500/10 rounded-full border border-brand-500/20">
               <span className="text-xs font-bold text-brand-400">Total Games Score: {gameScore}</span>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onComplete(planId!)}
              className="px-10 py-4 bg-brand-500 hover:bg-brand-600 rounded-2xl text-white font-black shadow-xl shadow-brand-500/30 transition-all flex items-center gap-3"
            >
              Start Learning Now
              <SkipForward size={20} />
            </motion.button>
          </motion.div>
        ) : error ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="p-4 bg-red-500/10 rounded-full mb-6">
               <AlertTriangle className="w-12 h-12 text-red-500" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">Generation Encountered a Hitch</h3>
            <p className="text-gray-400 mb-8 max-w-sm leading-relaxed">{error}</p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={onRetry}
                className="px-8 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-2xl transition-all"
              >
                Retry Generation
              </button>
              <button 
                onClick={() => navigate('/wizard')}
                className="px-8 py-3 border border-gray-700 text-gray-400 hover:bg-gray-800 font-bold rounded-2xl transition-all"
              >
                Back to Settings
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="h-full flex flex-col p-6 items-center">
            <div className="text-center mb-6">
              <h3 className="text-xl font-bold text-white mb-1">Pass the time with a game</h3>
              <p className="text-xs text-gray-500">Pick a challenge below</p>
            </div>
            
            {/* Game tabs */}
            <div className="flex gap-2 mb-6 bg-gray-800/50 p-1 rounded-2xl">
              {GAMES.map((game, idx) => (
                <button
                  key={game.id}
                  onClick={() => setSelectedGame(idx)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    selectedGame === idx 
                      ? 'bg-brand-500 text-white shadow-lg' 
                      : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                  }`}
                >
                  {game.label}
                </button>
              ))}
            </div>

            {/* Game Canvas */}
            <div className="w-full max-w-md flex-1 relative flex flex-col items-center">
               {gameScore > 0 && (
                 <motion.div 
                   initial={{ opacity: 0, y: -10 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="text-center text-sm font-black text-brand-400 mb-4 bg-brand-500/10 px-4 py-1.5 rounded-full border border-brand-500/20 shadow-lg shadow-brand-500/5"
                 >
                    Current Session Score: {gameScore}
                 </motion.div>
               )}

               <div className="w-full flex-1">
                 <AnimatePresence mode="wait">
                   <motion.div
                     key={selectedGame}
                     initial={{ opacity: 0, x: 20 }}
                     animate={{ opacity: 1, x: 0 }}
                     exit={{ opacity: 0, x: -20 }}
                     className="h-full"
                   >
                     {React.createElement(GAMES[selectedGame].component, { onScore: s => setGameScore(prev => prev + s) })}
                   </motion.div>
                 </AnimatePresence>
               </div>
            </div>

            {/* Skip Button Appearance */}
            <AnimatePresence>
              {showSkipButton && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 text-center"
                >
                  <button
                    onClick={handleForceSkip}
                    className="group flex flex-col items-center gap-2"
                  >
                    <div className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 px-5 py-2.5 rounded-full text-sm font-bold text-gray-300 transition-all">
                      <SkipForward size={16} />
                      Jump to Dashboard
                    </div>
                    <span className="text-[10px] text-gray-500 font-medium">Generation might still be processing</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};
