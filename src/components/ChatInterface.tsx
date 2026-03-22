import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Send, Sparkles, Youtube, CheckCircle, XCircle, BrainCircuit, Minimize2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { supabase } from '../lib/supabase';
import confetti from 'canvas-confetti';
// import { useAuth } from '../hooks/useAuth'; // Removed to fix TS warning

// --- Types ---
export interface ChatInterfaceProps {
  planId: string;
  courseName: string;
  currentTopic: string;
  dayNumber: number;
  userLevel: string;
  isFullScreen?: boolean;
  onClose?: () => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  parsed?: any;
  created_at: string;
}

// --- Subcomponents ---

const QuizCard = ({ quizData }: { quizData: any }) => {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const questions = quizData?.questions || [];
  
  const handleSelect = (qIndex: number, optIndex: number, isCorrect: boolean) => {
     if (answers[qIndex] !== undefined) return; // Prevent changing answer
     setAnswers(prev => ({ ...prev, [qIndex]: optIndex }));
     if (isCorrect) {
         confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 }, colors: ['#10B981'] });
     }
  };

  const isComplete = Object.keys(answers).length === questions.length;
  const score = questions.reduce((acc: number, q: any, i: number) => acc + (answers[i] === q.correct_index ? 1 : 0), 0);

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 mt-2 mb-4 w-full flex flex-col gap-6 shadow-sm">
       <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold mb-2">
          <BrainCircuit size={20} /> Knowledge Check
       </div>
       
       {questions.map((q: any, i: number) => {
          const answered = answers[i] !== undefined;
          const selectedIdx = answers[i];
          // const isSelectedCorrect = selectedIdx === q.correct_index; // Removed to fix TS warning

          return (
             <div key={i} className="flex flex-col gap-3">
                <p className="font-semibold text-dark dark:text-gray-100">{i + 1}. {q.question}</p>
                <div className="flex flex-col gap-2">
                   {q.options.map((opt: string, optIdx: number) => {
                      let btnState = "bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-primary";
                      if (answered) {
                         if (optIdx === q.correct_index) {
                            btnState = "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-500 text-emerald-700 dark:text-emerald-400";
                         } else if (optIdx === selectedIdx) {
                            btnState = "bg-red-50 dark:bg-red-900/30 border-red-500 text-red-700 dark:text-red-400";
                         } else {
                            btnState = "bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800 opacity-50";
                         }
                      }
                      
                      return (
                        <button 
                           key={optIdx} 
                           disabled={answered}
                           onClick={() => handleSelect(i, optIdx, optIdx === q.correct_index)}
                           className={`w-full text-left p-3 rounded-xl border-2 transition-all flex justify-between items-center ${btnState}`}
                        >
                           <span>{opt}</span>
                           {answered && optIdx === q.correct_index && <CheckCircle size={18} className="text-emerald-500 shrink-0" />}
                           {answered && optIdx === selectedIdx && optIdx !== q.correct_index && <XCircle size={18} className="text-red-500 shrink-0" />}
                        </button>
                      )
                   })}
                </div>
                {answered && (
                   <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-800 dark:text-indigo-300 rounded-xl text-sm mt-1">
                      <strong>Explanation:</strong> {q.explanation}
                   </motion.div>
                )}
             </div>
          )
       })}

       {isComplete && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-center gap-2">
             <div className="text-3xl font-black text-dark dark:text-white">{score} / {questions.length}</div>
             <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Score Achieved</p>
          </motion.div>
       )}
    </div>
  )
};

// --- Main Chat Component ---

export default function ChatInterface({ planId, courseName, currentTopic, dayNumber, userLevel, isFullScreen, onClose }: ChatInterfaceProps) {
  // const { profile } = useAuth(); // Removed to fix TS warning
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom
  useEffect(() => {
     if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
     }
  }, [messages, isLoading]);

  // Load History
  useEffect(() => {
     const fetchHistory = async () => {
         const { data, error } = await supabase
            .from('chat_messages')
            .select('*')
            .eq('plan_id', planId)
            .order('created_at', { ascending: false })
            .limit(20);
         
         if (data && !error) {
             const formatted = data.reverse().map(msg => {
                 let parsed;
                 if (msg.role === 'assistant') {
                     try { parsed = JSON.parse(msg.content); } catch (e) { /* ignore */ }
                 }
                 return { ...msg, parsed };
             });
             setMessages(formatted);
         }
     };
     fetchHistory();
  }, [planId]);

  const handleSend = async (text: string) => {
     if (!text.trim()) return;
     const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text, created_at: new Date().toISOString() };
     setMessages(prev => [...prev, userMsg]);
     setInput('');
     setIsLoading(true);

     // Truncate history mapped to Gemini format
     const chatHistory = messages.slice(-10).map(m => ({
          role: m.role,
          content: m.role === 'assistant' && typeof m.parsed === 'object' ? JSON.stringify(m.parsed) : m.content
     }));

     try {
         const { data: responseData, error } = await supabase.functions.invoke('chat', {
             body: { planId, message: text, dayNumber, currentTopic, courseName, userLevel, chatHistory }
         });

         if (error) throw error;
         
         const assistantMsg: Message = { 
             id: (Date.now() + 1).toString(), 
             role: 'assistant', 
             content: JSON.stringify(responseData), 
             parsed: responseData,
             created_at: new Date().toISOString() 
         };
         
         setMessages(prev => [...prev, assistantMsg]);
     } catch (err: any) {
         console.error("Chat Error:", err);
         const errorMsg: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: JSON.stringify({ type: "explain", content: "Sorry, I encountered an error connecting to the AI core. Please try again." }),
            parsed: { type: "explain", content: "Sorry, I encountered an error connecting to the AI core. Please try again." },
            created_at: new Date().toISOString()
         };
         setMessages(prev => [...prev, errorMsg]);
     } finally {
         setIsLoading(false);
     }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
       e.preventDefault();
       handleSend(input);
    }
  };

  const QUICK_ACTIONS = [
     "Explain today's topic",
     "Quiz me",
     "Find a video",
     "Summarize what I learned"
  ];

  return (
    <div className={`flex flex-col bg-slate-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl overflow-hidden ${isFullScreen ? 'h-full rounded-2xl' : 'h-full rounded-3xl'}`}>
       
       {/* Header */}
       <div className="bg-white dark:bg-[#0a0f1c] p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 w-full shrink pr-2 min-w-0">
             <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shrink-0">
                <Sparkles size={18} className="text-white" />
             </div>
             <div className="min-w-0">
                <h3 className="font-bold text-dark dark:text-white truncate">Tutor: {currentTopic}</h3>
                <p className="text-xs text-gray-500 font-medium truncate">Day {dayNumber} • {courseName}</p>
             </div>
          </div>
          {onClose && (
             <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors shrink-0">
                <Minimize2 size={18} />
             </button>
          )}
       </div>

       {/* Chat Area */}
       <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
          {messages.length === 0 && !isLoading && (
             <div className="h-full flex flex-col items-center justify-center text-center opacity-50 px-4">
                <BrainCircuit size={48} className="text-primary mb-4" />
                <p className="text-gray-500">I am ready to help you master <strong>{currentTopic}</strong> today. Ask me anything!</p>
             </div>
          )}

          {messages.map((msg) => {
             const isUser = msg.role === 'user';
             return (
               <motion.div 
                 key={msg.id} 
                 initial={{ opacity: 0, y: 10 }} 
                 animate={{ opacity: 1, y: 0 }}
                 className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-full`}
               >
                  <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-5 py-3.5 shadow-sm text-[15px] leading-relaxed ${
                     isUser ? 'bg-primary text-white rounded-br-sm shadow-primary/20' : 'bg-white dark:bg-gray-800 text-dark dark:text-gray-100 border border-gray-100 dark:border-gray-700 rounded-bl-sm shadow-gray-200/50 dark:shadow-none'
                  }`}>
                     {isUser ? (
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                     ) : (
                        msg.parsed ? (
                           <div className="flex flex-col gap-3 w-full">
                              {msg.parsed.type === 'encourage' && (
                                 <div className="flex items-center gap-2 text-amber-500 font-bold mb-1">
                                    <Sparkles size={18} /> Encouragement
                                 </div>
                              )}
                              
                              <div className="prose prose-sm dark:prose-invert max-w-none break-words overflow-hidden">
                                 <ReactMarkdown>{msg.parsed.content}</ReactMarkdown>
                              </div>

                              {msg.parsed.type === 'youtube' && msg.parsed.youtube_query && (
                                 <div className="mt-3 p-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-xl flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                       <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-500/20 text-red-500 flex items-center justify-center shrink-0">
                                          <Youtube size={20} />
                                       </div>
                                       <div className="min-w-0">
                                          <p className="font-bold text-red-700 dark:text-red-400 text-sm truncate">Video Suggestion</p>
                                          <p className="text-xs text-red-600/70 dark:text-red-400/70 truncate">{msg.parsed.youtube_query}</p>
                                       </div>
                                    </div>
                                    <button 
                                      onClick={() => window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(msg.parsed.youtube_query)}`, '_blank')}
                                      className="px-4 py-2 bg-red-500 text-white text-xs font-bold rounded-lg shrink-0 hover:bg-red-600 transition-colors"
                                    >
                                       Watch
                                    </button>
                                 </div>
                              )}

                              {msg.parsed.type === 'quiz' && (
                                 <QuizCard quizData={msg.parsed.quiz} />
                              )}
                           </div>
                        ) : (
                           <div className="whitespace-pre-wrap">{msg.content}</div>
                        )
                     )}
                  </div>

                  {/* Suggested Followups */}
                  {!isUser && msg.parsed?.suggested_followups && msg.parsed.suggested_followups.length > 0 && (
                     <div className="flex flex-wrap gap-2 mt-3 pl-2">
                        {msg.parsed.suggested_followups.map((f: string, idx: number) => (
                           <button 
                             key={idx}
                             onClick={() => handleSend(f)}
                             className="px-3 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-primary/10 hover:text-primary rounded-full text-xs font-semibold border border-gray-200 dark:border-gray-700 transition-colors text-left"
                           >
                              {f}
                           </button>
                        ))}
                     </div>
                  )}
               </motion.div>
             );
          })}

          {isLoading && (
             <div className="flex items-start">
               <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-bl-sm px-5 py-4 shadow-sm flex items-center gap-1.5">
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-2 h-2 rounded-full bg-primary/60" />
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2 h-2 rounded-full bg-primary/60" />
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2 h-2 rounded-full bg-primary/60" />
               </div>
             </div>
          )}
       </div>

       {/* Input Area */}
       <div className="bg-white dark:bg-[#0a0f1c] p-3 md:p-4 border-t border-gray-100 dark:border-gray-800 shrink-0">
          
          {/* Quick Actions Bar */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-3 mb-1">
             {QUICK_ACTIONS.map((action, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(action)}
                  className="px-3 py-1.5 rounded-full bg-primary/5 border border-primary/20 text-primary text-xs font-extrabold whitespace-nowrap hover:bg-primary hover:text-white transition-colors"
                >
                   {action}
                </button>
             ))}
          </div>

          <div className="relative flex items-end gap-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-2 focus-within:border-primary focus-within:ring-2 ring-primary/20 transition-all">
             <textarea 
               value={input}
               onChange={e => setInput(e.target.value)}
               onKeyDown={handleKeyDown}
               placeholder={`Ask about ${currentTopic}...`}
               className="w-full bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[44px] py-3 text-[15px] dark:text-white placeholder-gray-400"
               rows={input.split('\n').length > 1 ? Math.min(input.split('\n').length, 4) : 1}
             />
             <button 
               onClick={() => handleSend(input)}
               disabled={!input.trim() || isLoading}
               className="w-10 h-10 shrink-0 rounded-xl bg-primary text-white flex items-center justify-center disabled:opacity-50 disabled:bg-gray-300 disabled:text-gray-500 transition-colors mb-0.5 mr-0.5"
             >
                <Send size={18} className="ml-0.5" />
             </button>
          </div>
       </div>

    </div>
  );
}
