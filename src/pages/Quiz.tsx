import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Timer, 
  Award, 
  RotateCcw,
  LayoutDashboard
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';

// --- Types ---

interface Question {
  id: number;
  question: string;
  code_snippet?: string;
  options: string[];
  correct_index: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface QuizData {
  title: string;
  questions: Question[];
}

// --- Components ---

const ProgressBar = ({ current, total }: { current: number, total: number }) => {
  const percentage = (current / total) * 100;
  return (
    <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        className="h-full bg-primary"
      />
    </div>
  );
};

const QuizPage: React.FC = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  // Initial Fetch
  useEffect(() => {
    const fetchQuiz = async () => {
      const topic = searchParams.get('topic') || 'Web Development';
      const difficulty = searchParams.get('difficulty') || 'beginner';
      const planId = searchParams.get('planId');

      try {
        const { data, error } = await supabase.functions.invoke('run-quiz', {
          body: {
            topic,
            difficulty,
            numQuestions: 10,
            planId,
            coveredTopics: [topic] // Simplified for now
          }
        });

        if (error) throw error;
        setQuiz(data);
        setTimeLeft(10 * 60); // 10 minutes
      } catch (err) {
        console.error("Quiz Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [searchParams]);

  // Timer
  useEffect(() => {
    if (loading || showResults || !quiz) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, showResults, quiz]);

  const handleSubmit = async () => {
    setShowResults(true);
    const score = quiz?.questions.reduce((acc, q, i) => acc + (answers[i] === q.correct_index ? 1 : 0), 0) || 0;
    const percentage = (score / (quiz?.questions.length || 1)) * 100;

    if (percentage >= 80) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
    }

    // Persist to DB
    if (profile?.id) {
        await supabase.from('quiz_results').insert({
            user_id: profile.id,
            plan_id: searchParams.get('planId'),
            topic: quiz?.title,
            score,
            total_questions: quiz?.questions.length,
            score_percent: percentage
        });
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <div className="w-16 h-16 border-4 border-gray-100 border-t-primary rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold dark:text-white">Generating your custom quiz...</h2>
        <p className="text-gray-500">Scanning your learning path for topics</p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <AlertCircle size={48} className="text-red-500 mb-4" />
        <h2 className="text-xl font-bold dark:text-white">Failed to load quiz</h2>
        <button onClick={() => navigate(-1)} className="mt-4 px-6 py-2 bg-primary text-white rounded-lg">Go Back</button>
      </div>
    );
  }

  const currentQ = quiz.questions[currentIdx];

  // Results Screen Logic
  if (showResults) {
    const score = quiz.questions.reduce((acc, q, i) => acc + (answers[i] === q.correct_index ? 1 : 0), 0);
    const percentage = Math.round((score / quiz.questions.length) * 100);
    const isSuccess = percentage >= 70;

    return (
      <div className="min-h-screen pt-24 pb-12 px-4 max-w-4xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-900 rounded-3xl p-8 shadow-xl border border-gray-100 dark:border-gray-800 text-center mb-8"
        >
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isSuccess ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400'}`}>
            <Award size={40} />
          </div>
          <h1 className="text-3xl font-black text-dark dark:text-white mb-2">Quiz Complete!</h1>
          <p className="text-gray-500 mb-8">{quiz.title}</p>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
            <div className="p-6 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
               <p className="text-xs font-bold text-gray-400 uppercase mb-2">Score</p>
               <p className="text-3xl font-black text-primary">{score}/{quiz.questions.length}</p>
            </div>
            <div className="p-6 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
               <p className="text-xs font-bold text-gray-400 uppercase mb-2">Percentage</p>
               <p className="text-3xl font-black text-primary">{percentage}%</p>
            </div>
            <div className="p-6 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 col-span-2 md:col-span-1">
               <p className="text-xs font-bold text-gray-400 uppercase mb-2">Status</p>
               <p className={`text-2xl font-black ${isSuccess ? 'text-emerald-500' : 'text-orange-500'}`}>
                 {isSuccess ? 'Passed' : 'Try Again'}
               </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
             <button onClick={() => window.location.reload()} className="flex items-center gap-2 px-8 py-3 bg-primary text-white rounded-full font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-transform">
                <RotateCcw size={18} /> Retake Quiz
             </button>
             <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 px-8 py-3 bg-white dark:bg-gray-800 border-2 border-gray-100 dark:border-gray-700 text-dark dark:text-white rounded-full font-bold hover:bg-gray-50 transition-colors">
                <LayoutDashboard size={18} /> Dashboard
             </button>
          </div>
        </motion.div>

        {/* Detailed Breakdown */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold dark:text-white px-2">Question Breakdown</h2>
          {quiz.questions.map((q, i) => {
            const userAnswer = answers[i];
            const isCorrect = userAnswer === q.correct_index;

            return (
              <motion.div 
                key={q.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-gray-900 rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm"
              >
                <div className="flex justify-between items-start gap-4 mb-4">
                  <p className="font-bold text-lg dark:text-white">{i + 1}. {q.question}</p>
                  {isCorrect ? (
                    <CheckCircle2 className="text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="text-red-500 shrink-0" />
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                  <div className={`p-4 rounded-xl border ${isCorrect ? 'bg-emerald-50 border-emerald-100 dark:bg-emerald-900/10' : 'bg-red-50 border-red-100 dark:bg-red-900/10'}`}>
                    <p className="text-xs font-bold uppercase mb-1 opacity-60">Your Answer</p>
                    <p className="font-semibold">{userAnswer !== undefined ? q.options[userAnswer] : 'No answer'}</p>
                  </div>
                  {!isCorrect && (
                    <div className="p-4 rounded-xl border bg-emerald-50 border-emerald-100 dark:bg-emerald-900/10">
                      <p className="text-xs font-bold uppercase mb-1 opacity-60">Correct Answer</p>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">{q.options[q.correct_index]}</p>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-indigo-50 dark:bg-indigo-900/10 rounded-xl">
                   <p className="text-sm dark:text-gray-300"><strong>Explanation:</strong> {q.explanation}</p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f1c] pt-24 pb-32">
       <div className="max-w-4xl mx-auto px-4">
          
          {/* Quiz Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
             <div>
                <h1 className="text-2xl font-black text-dark dark:text-white">{quiz.title}</h1>
                <p className="text-gray-500 text-sm font-medium">Question {currentIdx + 1} of {quiz.questions.length}</p>
             </div>
             <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm">
                   <Timer size={18} className="text-primary" />
                   <span className="font-mono font-bold text-lg dark:text-white">{formatTime(timeLeft)}</span>
                </div>
                <button onClick={() => { if(confirm("Are you sure you want to quit?")) navigate(-1); }} className="p-2 text-gray-400 hover:text-red-500">
                   <XCircle size={24} />
                </button>
             </div>
          </div>

          <ProgressBar current={currentIdx + 1} total={quiz.questions.length} />

          {/* Question Card */}
          <div className="mt-8 bg-white dark:bg-gray-900 rounded-3xl p-8 md:p-12 shadow-xl border border-gray-100 dark:border-gray-800 relative overflow-hidden">
             
             {/* Difficulty Badge */}
             <div className="absolute top-6 right-8">
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  currentQ.difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700' :
                  currentQ.difficulty === 'medium' ? 'bg-orange-100 text-orange-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {currentQ.difficulty}
                </span>
             </div>

             <motion.div 
               key={currentIdx}
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               className="space-y-8"
             >
                <h2 className="text-2xl font-bold text-dark dark:text-white leading-tight">
                  {currentQ.question}
                </h2>

                {currentQ.code_snippet && (
                  <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800">
                    <SyntaxHighlighter 
                      language="javascript" 
                      style={atomDark}
                      customStyle={{ margin: 0, padding: '1.5rem', fontSize: '14px' }}
                    >
                      {currentQ.code_snippet}
                    </SyntaxHighlighter>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3">
                   {currentQ.options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => setAnswers(prev => ({ ...prev, [currentIdx]: idx }))}
                        className={`group relative w-full text-left p-6 rounded-2xl border-2 transition-all flex items-center gap-4 ${
                          answers[currentIdx] === idx 
                          ? 'border-primary bg-primary/5 text-primary' 
                          : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 text-dark dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                         <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                           answers[currentIdx] === idx 
                           ? 'bg-primary border-primary text-white' 
                           : 'border-gray-200 dark:border-gray-700 text-gray-400 group-hover:border-gray-400'
                         }`}>
                           {String.fromCharCode(65 + idx)}
                         </div>
                         <span className="font-semibold">{option}</span>
                         
                         {answers[currentIdx] === idx && (
                           <motion.div layoutId="choice-active" className="absolute right-6">
                              <CheckCircle2 size={24} className="text-primary fill-primary/10" />
                           </motion.div>
                         )}
                      </button>
                   ))}
                </div>
             </motion.div>
          </div>

          {/* Navigation */}
          <div className="mt-8 flex justify-between items-center px-2">
             <button 
               onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
               disabled={currentIdx === 0}
               className="flex items-center gap-2 text-gray-500 font-bold disabled:opacity-30 px-4 py-2 hover:text-dark transition-colors"
             >
                <ChevronLeft size={20} /> Previous
             </button>
             
             {currentIdx === quiz.questions.length - 1 ? (
                <button 
                  onClick={handleSubmit}
                  disabled={Object.keys(answers).length < quiz.questions.length}
                  className="px-10 py-4 bg-dark dark:bg-white text-white dark:text-dark rounded-full font-bold shadow-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                   Final Submit
                </button>
             ) : (
                <button 
                   onClick={() => setCurrentIdx(prev => prev + 1)}
                   disabled={answers[currentIdx] === undefined}
                   className="flex items-center gap-2 group px-10 py-4 bg-primary text-white rounded-full font-bold shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                   Next Question <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
             )}
          </div>

       </div>
    </div>
  );
};

export default QuizPage;
