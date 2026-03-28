import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, Youtube, BookOpen, X, Bot, User, MessageSquare } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { Helmet } from 'react-helmet-async';
import { useToastStore } from '../store/toastStore';
import Skeleton from '../components/Skeleton';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type?: 'explain' | 'youtube' | 'quiz' | 'encourage';
  created_at: string;
}

const Chat: React.FC = () => {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('chat_messages')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });
        
        if (error) throw error;
        if (data) setMessages(data);
      } catch (err: any) {
        useToastStore.getState().addToast(err.message || "Failed to load chat history.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: Message = {
      id: Math.random().toString(36).substr(2, 9),
      role: 'user',
      content: input,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // Save user message to Supabase
      await supabase.from('chat_messages').insert({
        user_id: user?.id,
        role: 'user',
        content: userMsg.content
      });

      // Call Edge Function (Mocked for demo, should call /functions/chat)
      setTimeout(async () => {
        const aiMsg: Message = {
          id: Math.random().toString(36).substr(2, 9),
          role: 'assistant',
          content: "I'm your AI career tutor. I can help you understand complex topics, find study resources, or test your knowledge with a quick quiz. What would you like to explore today?",
          type: 'explain',
          created_at: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, aiMsg]);
        setIsTyping(false);
        
        // Save AI response
        await supabase.from('chat_messages').insert({
          user_id: user?.id,
          role: 'assistant',
          content: aiMsg.content,
          type: aiMsg.type
        });
      }, 1500);

    } catch (err: any) {
      useToastStore.getState().addToast("Failed to connect to AI tutor.", "error");
      setIsTyping(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto pt-10 pb-20 px-4 h-[calc(100vh-80px)] overflow-hidden flex flex-col">
        <div className="flex items-center gap-4 mb-8">
          <Skeleton variant="circle" width="48px" height="48px" />
          <div className="space-y-2">
            <Skeleton width="200px" height="20px" />
            <Skeleton width="150px" height="12px" />
          </div>
        </div>
        <div className="h-screen bg-gray-50 dark:bg-[#0a0f1c] flex flex-col overflow-hidden">
          <Skeleton height="100px" width="70%" className="rounded-2xl" />
          <Skeleton height="80px" width="60%" className="rounded-2xl ml-auto" />
          <Skeleton height="120px" width="80%" className="rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pt-10 pb-20 px-4 h-[calc(100vh-80px)] overflow-hidden flex flex-col">
      <Helmet>
        <title>AI Career Tutor | Career Blueprint</title>
        <meta name="description" content="Chat with our context-aware AI tutor to accelerate your learning journey." />
      </Helmet>

      {/* Header */}
      <header className="flex items-center justify-between mb-8 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary border border-primary/20">
            <Bot size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-dark dark:text-white leading-none">AI Career Tutor</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active • Frontend Path</p>
            </div>
          </div>
        </div>
        <button className="p-2 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-500 hover:text-dark dark:hover:text-white transition-colors">
          <X size={20} />
        </button>
      </header>

      {/* Chat Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto pr-4 -mr-4 space-y-6 pb-10 scroll-smooth custom-scrollbar"
      >
        <AnimatePresence mode="popLayout">
          {messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full text-center py-20"
            >
              <div className="w-20 h-20 bg-primary/5 rounded-full flex items-center justify-center mb-6">
                <MessageSquare size={40} className="text-primary/40" />
              </div>
              <h2 className="text-2xl font-bold text-dark dark:text-white mb-2">Hello there!</h2>
              <p className="text-gray-500 max-w-sm">
                I'm your dedicated study partner. Ask me anything about your current learning path or topics you're curious about.
              </p>
            </motion.div>
          ) : (
            messages.map((msg, idx) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex gap-4 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1 ${
                    msg.role === 'user' ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm'
                  }`}>
                    {msg.role === 'user' ? <User size={16} /> : <Sparkles size={16} className="text-primary" />}
                  </div>
                  
                  <div className={`space-y-3 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`p-4 rounded-2xl shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-primary text-white rounded-tr-none' 
                        : 'bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-tl-none text-dark dark:text-gray-200'
                    }`}>
                      <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    </div>

                    {msg.type === 'explain' && (
                      <div className="flex flex-wrap gap-2">
                        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:border-primary hover:text-primary transition-all shadow-sm">
                          <Youtube size={14} className="text-red-500" /> Watch Video
                        </button>
                        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 hover:border-orange-500 hover:text-orange-500 transition-all shadow-sm">
                          <BookOpen size={14} className="text-orange-500" /> Take Quiz
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}

          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-center">
                  <Sparkles size={16} className="text-primary" />
                </div>
                <div className="flex gap-1.5 p-4 bg-white dark:bg-gray-950 border border-gray-100 dark:border-gray-800 rounded-2xl rounded-tl-none shadow-sm">
                   {[0, 1, 2].map(i => (
                     <motion.div 
                       key={i}
                       animate={{ y: [0, -4, 0] }}
                       transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                       className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-600 rounded-full"
                     />
                   ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input Area */}
      <footer className="mt-6 relative shrink-0">
        <form 
          onSubmit={handleSend}
          className="relative group h-14"
        >
          <div className="absolute inset-0 bg-primary/20 rounded-2xl blur-xl group-hover:bg-primary/30 transition-all scale-95 -z-10" />
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about today's topic..."
            className="w-full h-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl pl-6 pr-14 shadow-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-dark dark:text-white font-medium"
          />
          <button 
            type="submit"
            disabled={!input.trim() || isTyping}
            className={`absolute right-2 top-2 h-10 w-10 rounded-xl flex items-center justify-center transition-all ${
              input.trim() && !isTyping ? 'bg-primary text-white shadow-lg' : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
            }`}
          >
            <Send size={20} />
          </button>
        </form>
        <p className="text-[10px] text-gray-400 text-center mt-3 font-bold uppercase tracking-widest">
          AI may provide inaccurate info. Verification is recommended.
        </p>
      </footer>
    </div>
  );
};

export default Chat;
