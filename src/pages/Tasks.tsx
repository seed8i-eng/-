import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Loader2, CheckCircle2, RotateCcw, Sparkles, Coins, Feather, Zap, Flame, RefreshCcw, Wallet, Timer, Share2, Video, Database, LayoutGrid } from 'lucide-react';
import { cn } from '../lib/utils';

// Decorative Confetti Component
const ConfettiBurst = () => {
  const colors = ["bg-yellow-400", "bg-blue-400", "bg-green-400", "bg-pink-400", "bg-purple-400", "bg-orange-400"];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {[...Array(60)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ 
            x: "50%", 
            y: "50%", 
            scale: 0,
            opacity: 1,
            rotate: 0
          }}
          animate={{ 
            x: `${Math.random() * 140 - 20}%`, 
            y: `${Math.random() * 140 - 20}%`, 
            scale: [0, Math.random() * 2 + 1, 0],
            opacity: [1, 1, 0],
            rotate: Math.random() * 720
          }}
          transition={{ 
            duration: Math.random() * 1 + 1.5, 
            ease: "easeOut",
            delay: Math.random() * 0.3
          }}
          className={cn(
            "absolute w-2 h-2",
            i % 2 === 0 ? "rounded-full" : "rounded-sm",
            colors[i % colors.length]
          )}
        />
      ))}
    </div>
  );
};

export default function Tasks() {
  const { user, token, refreshUser } = useAuth();
  const { t, language } = useLanguage();
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [complete, setComplete] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [lastReward, setLastReward] = useState(1.5);
  const [lastIqdReward, setLastIqdReward] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [taskInsight, setTaskInsight] = useState<string>('');
  const [loadingInsight, setLoadingInsight] = useState(false);

  const categories = [
    { id: 'all', label: t('allCategories'), icon: LayoutGrid },
    { id: 'social', label: t('socialMedia'), icon: Share2 },
    { id: 'content', label: t('contentCreation'), icon: Video },
    { id: 'data', label: t('dataEntry'), icon: Database },
  ];

  const tasks = [
    { id: 1, name: language === 'ar' ? 'إعجاب بمنشور' : 'Like Post', category: 'social', difficulty: 'easy' },
    { id: 2, name: language === 'ar' ? 'متابعة حساب' : 'Follow Account', category: 'social', difficulty: 'easy' },
    { id: 3, name: language === 'ar' ? 'مشاركة محتوى' : 'Share Content', category: 'social', difficulty: 'medium' },
    { id: 4, name: language === 'ar' ? 'إنشاء حملة' : 'Create Campaign', category: 'social', difficulty: 'hard' },
    
    { id: 5, name: language === 'ar' ? 'تعليق على فيديو' : 'Comment on Video', category: 'content', difficulty: 'easy' },
    { id: 6, name: language === 'ar' ? 'كتابة مراجعة' : 'Write Review', category: 'content', difficulty: 'medium' },
    { id: 7, name: language === 'ar' ? 'تحرير نص' : 'Edit Script', category: 'content', difficulty: 'hard' },
    
    { id: 8, name: language === 'ar' ? 'كود كابتشا' : 'Solve Captcha', category: 'data', difficulty: 'easy' },
    { id: 9, name: language === 'ar' ? 'التحقق من البيانات' : 'Verify Data', category: 'data', difficulty: 'medium' },
    { id: 10, name: language === 'ar' ? 'إدخال قاعدة بيانات' : 'Database Entry', category: 'data', difficulty: 'hard' },
  ];

  const [selectedTaskId, setSelectedTaskId] = useState<number>(1);
  const [selectedDifficultyFilter, setSelectedDifficultyFilter] = useState<string>('all');
  const currentTask = tasks.find(tk => tk.id === selectedTaskId) || tasks[0];
  // Sync difficulty with current task
  useEffect(() => {
    setDifficulty(currentTask.difficulty as any);
    fetchTaskInsight(currentTask);
  }, [selectedTaskId]);

  const fetchTaskInsight = async (task: any) => {
    setLoadingInsight(true);
    try {
      const res = await fetch('/api/tasks/insight', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          taskName: task.name,
          category: categories.find(c => c.id === task.category)?.label || task.category,
          difficulty: task.difficulty,
          language
        })
      });
      if (res.ok) {
        const data = await res.json();
        setTaskInsight(data.insight);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingInsight(false);
    }
  };

  const filteredTasks = tasks.filter(tk => {
    const categoryMatch = selectedCategory === 'all' || tk.category === selectedCategory;
    const difficultyMatch = selectedDifficultyFilter === 'all' || tk.difficulty === selectedDifficultyFilter;
    return categoryMatch && difficultyMatch;
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshUser();
    // Simulate a bit of loading for visual feedback
    await new Promise(resolve => setTimeout(resolve, 800));
    setIsRefreshing(false);
  };

  const startTask = () => {
    if (isProcessing) return;
    setShowConfirm(false);
    setIsProcessing(true);
    setComplete(false);
    setProgress(0);

    const durations = {
      easy: 3000,
      medium: 7000,
      hard: 15000
    };

    const duration = durations[difficulty];
    const interval = 50;
    const steps = duration / interval;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      setProgress((currentStep / steps) * 100);

      if (currentStep >= steps) {
        clearInterval(timer);
        completeTask();
      }
    }, interval);
  };

  const completeTask = async () => {
    try {
      const res = await fetch('/api/tasks/complete', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ difficulty })
      });
      if (res.ok) {
        const data = await res.json();
        setLastReward(data.reward);
        setLastIqdReward(data.iqdReward || 0);
        await refreshUser();
        setComplete(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const difficulties = [
    { id: 'easy', label: t('easy'), reward: 0.5, time: 3, icon: Feather, color: 'text-emerald-500', bg: 'bg-emerald-50', stars: 1 },
    { id: 'medium', label: t('medium'), reward: 1.5, time: 7, icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50', stars: 2 },
    { id: 'hard', label: t('hard'), reward: 4.0, time: 15, icon: Flame, color: 'text-rose-500', bg: 'bg-rose-50', stars: 3 },
  ] as const;

  const multipliers: Record<number, number> = {
    1: 1.5,
    2: 3.0,
    3: 6.0,
    4: 10.0,
    5: 18.0
  };

  const isMembershipActive = user?.membership_level && user?.membership_level > 0 && user?.membership_expiry && new Date(user.membership_expiry) > new Date();
  const currentMultiplier = isMembershipActive ? multipliers[user.membership_level] || 1 : 1;
  const selectedDiff = difficulties.find(d => d.id === difficulty);
  const totalEstimatedReward = (selectedDiff?.reward ?? 0) * currentMultiplier;

  const membershipPlans = [
    { level: 1, dailyLimit: 2000, color: 'bg-emerald-500' },
    { level: 2, dailyLimit: 7000, color: 'bg-amber-500' },
    { level: 3, dailyLimit: 13000, color: 'bg-rose-500' },
    { level: 4, dailyLimit: 18000, color: 'bg-blue-500' },
    { level: 5, dailyLimit: 20000, color: 'bg-purple-500' },
  ];

  const currentPlan = membershipPlans.find(p => p.level === user?.membership_level);
  const dailyLimitValue = currentPlan?.dailyLimit;

  const today = new Date().toISOString().split('T')[0];
  const isLimitReached = user?.membership_level && user.membership_level > 0 && user.last_membership_claim === today;

  return (
    <div className="max-w-2xl mx-auto space-y-8 py-12 px-4 md:px-0">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="text-center md:text-left rtl:md:text-right">
          <h2 className="text-4xl font-black tracking-tight mb-2 text-[#141414]">{t('dailyTasks')}</h2>
          <p className="text-[#666] font-medium text-lg leading-relaxed">{t('taskButtonDesc')}</p>
        </div>
        
        <div className="flex flex-col space-y-3">
          <motion.div 
            key={user?.balance}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white px-6 py-4 rounded-[2rem] border border-[#E5E5E5] shadow-sm flex items-center space-x-3 rtl:space-x-reverse"
          >
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-2xl">
              <Wallet size={20} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#999]">{t('usdtBalance')}</span>
              <span className="text-xl font-black tracking-tight text-[#141414]">${user?.balance?.toFixed(2) || '0.00'}</span>
            </div>
          </motion.div>

          {user?.membership_level ? (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-white px-6 py-3 rounded-2xl border border-[#E5E5E5] shadow-sm flex items-center justify-between min-w-[200px]"
            >
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <div className={cn("w-2 h-2 rounded-full animate-pulse", currentPlan?.color || 'bg-gray-400')} />
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#666]">
                  {language === 'ar' ? 'الربح اليومي' : 'Daily Profit'} V{user.membership_level}
                </span>
              </div>
              <span className="text-xs font-black text-[#141414]">
                {isLimitReached ? dailyLimitValue?.toLocaleString() : '0'} / {dailyLimitValue?.toLocaleString()} IQD
              </span>
            </motion.div>
          ) : null}
        </div>
      </div>

      <div className="bg-white rounded-[3rem] p-12 border border-[#E5E5E5] shadow-sm flex flex-col items-center justify-center min-h-[500px] relative overflow-hidden">
        <AnimatePresence mode="wait">
          {!complete ? (
            <motion.div 
              key="task-active"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1, filter: "blur(10px)" }}
              className="flex flex-col items-center space-y-10 w-full"
            >
              {/* Limit reached banner */}
              {isLimitReached ? (
                <motion.div
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="w-full bg-orange-50 border border-orange-100 rounded-[2.5rem] p-8 flex flex-col items-center text-center space-y-4"
                >
                  <div className="p-4 bg-white rounded-3xl text-orange-500 shadow-sm ring-1 ring-orange-200">
                    <Timer size={32} strokeWidth={2.5} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xl font-black text-orange-950 uppercase tracking-tight">{t('dailyLimitReached')}</p>
                    <p className="text-sm text-orange-700 font-bold max-w-[280px] leading-relaxed">
                      {t('comeBackTomorrow')}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse bg-orange-100/50 px-4 py-2 rounded-xl text-orange-800 font-bold text-xs uppercase tracking-widest">
                    <span>{t('nextReset')}:</span>
                    <span className="text-orange-900">00:00 UTC</span>
                  </div>
                </motion.div>
              ) : (
                <div className="w-full h-px bg-gradient-to-r from-transparent via-[#E5E5E5] to-transparent opacity-50" />
              )}

              {/* Category & Difficulty Filters */}
              <div className="w-full space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center px-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#999]">{language === 'ar' ? 'تصنيفات المهام' : 'Task Categories'}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={cn(
                          "flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                          selectedCategory === cat.id 
                            ? "bg-[#141414] text-white shadow-lg" 
                            : "bg-[#F8F8F8] text-[#999] hover:bg-[#F0F0F0] hover:text-[#666] border border-transparent hover:border-[#E5E5E5]"
                        )}
                      >
                        <cat.icon size={12} />
                        <span>{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center px-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#999]">{language === 'ar' ? 'درجة الصعوبة' : 'Task Difficulty'}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setSelectedDifficultyFilter('all')}
                      className={cn(
                        "flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                        selectedDifficultyFilter === 'all' 
                          ? "bg-[#141414] text-white shadow-lg" 
                          : "bg-[#F8F8F8] text-[#999] hover:bg-[#F0F0F0] hover:text-[#666] border border-transparent hover:border-[#E5E5E5]"
                      )}
                    >
                      <LayoutGrid size={12} />
                      <span>{t('allCategories')}</span>
                    </button>
                    {difficulties.map((diff) => (
                      <button
                        key={diff.id}
                        onClick={() => setSelectedDifficultyFilter(diff.id)}
                        className={cn(
                          "flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                          selectedDifficultyFilter === diff.id 
                            ? "bg-[#141414] text-white shadow-lg" 
                            : cn("bg-[#F8F8F8] border border-transparent hover:border-[#E5E5E5]", diff.color)
                        )}
                      >
                        <diff.icon size={12} />
                        <span>{diff.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Task Selection Grid */}
              <div className="w-full space-y-4">
                <div className="flex justify-between items-center px-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#999]">{language === 'ar' ? 'اختر مهمة' : 'Select a Task'}</p>
                  <button 
                    onClick={handleRefresh}
                    disabled={isRefreshing || isProcessing}
                    className="flex items-center space-x-1.5 rtl:space-x-reverse text-[#999] hover:text-[#141414] transition-colors disabled:opacity-50"
                  >
                    <RefreshCcw size={14} className={cn(isRefreshing && "animate-spin")} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">{t('refreshTasks')}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredTasks.map((task) => {
                    const diffData = difficulties.find(d => d.id === task.difficulty)!;
                    const adjustedReward = diffData.reward * currentMultiplier;
                    const isSelected = selectedTaskId === task.id;
                    
                    return (
                      <button
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        disabled={isProcessing || isLimitReached}
                        className={cn(
                          "flex flex-col items-center p-4 rounded-3xl border-2 transition-all relative overflow-hidden group text-center",
                          isSelected 
                            ? (isLimitReached ? "border-[#E5E5E5] bg-[#F5F5F5] text-[#999]" : "border-[#141414] bg-[#141414] text-white shadow-lg shadow-black/10 scale-[1.02]")
                            : cn("border-[#F0F0F0] hover:border-[#141414] text-[#141414]", diffData.bg),
                          isLimitReached && !isSelected && "opacity-50 grayscale"
                        )}
                      >
                        <div className={cn(
                          "p-2 rounded-xl mb-3 transition-colors",
                          isSelected 
                            ? (isLimitReached ? "bg-white/50" : "bg-white/10")
                            : "bg-white shadow-sm"
                        )}>
                          <diffData.icon size={18} className={(isSelected && !isLimitReached) ? "text-white" : diffData.color} />
                        </div>
                        <span className="font-bold text-xs mb-1 line-clamp-1">{task.name}</span>
                        <div className={cn(
                          "flex flex-col items-center text-[9px] font-bold uppercase tracking-tighter opacity-70",
                          (isSelected && !isLimitReached) ? "text-white/80" : "text-[#666]"
                        )}>
                          <span>${adjustedReward.toFixed(2)}</span>
                          <div className="flex items-center space-x-0.5 mt-1">
                            {[...Array(diffData.stars)].map((_, i) => (
                              <div key={i} className={cn("w-1 h-1 rounded-full", isSelected ? "bg-white" : diffData.color.replace('text-', 'bg-'))} />
                            ))}
                          </div>
                        </div>

                        {isSelected && !isLimitReached && (
                          <motion.div 
                            layoutId="task-dot"
                            className="absolute top-2 right-2 w-1.5 h-1.5 bg-white rounded-full"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative">
                {/* Outer ring */}
                <div className={cn(
                  "w-40 h-40 rounded-full border-4 border-[#F5F5F5] flex items-center justify-center relative overflow-hidden group",
                  isLimitReached && "opacity-50"
                )}>
                  <AnimatePresence>
                    {isProcessing && (
                      <motion.div 
                        className="absolute inset-0 bg-[#141414]"
                        initial={{ y: "100%" }}
                        animate={{ y: `${100 - progress}%` }}
                        transition={{ ease: "linear" }}
                      />
                    )}
                  </AnimatePresence>
                  <div className={cn(
                    "relative z-10 p-6 rounded-full transition-all duration-300",
                    isProcessing ? "bg-white text-[#141414]" : (isLimitReached ? "bg-[#E5E5E5] text-[#999]" : "bg-[#141414] text-white shadow-xl group-hover:scale-110")
                  )}>
                    {isProcessing ? <Loader2 size={36} className="animate-spin" /> : <Play size={36} className="ml-1 rtl:mr-1 rtl:ml-0" />}
                  </div>
                </div>
              </div>

              <div className="w-full space-y-6">
                <button
                  onClick={() => setShowConfirm(true)}
                  disabled={isProcessing || isLimitReached}
                  className={cn(
                    "w-full py-5 rounded-3xl font-bold text-xl transition-all shadow-xl shadow-black/5 flex items-center justify-center space-x-3 rtl:space-x-reverse",
                    (isProcessing || isLimitReached)
                      ? "bg-[#F5F5F5] text-[#999] cursor-not-allowed" 
                      : "bg-[#141414] text-white hover:scale-[1.02] active:scale-[0.98]"
                  )}
                >
                  <span>
                    {isProcessing 
                      ? `${t('processing')}... ${Math.round(progress)}%` 
                      : isLimitReached 
                        ? t('dailyLimitReached') 
                        : t('executeTask')}
                  </span>
                </button>

                {/* AI Insight Section */}
                <AnimatePresence>
                  {!isProcessing && !isLimitReached && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="w-full p-6 bg-purple-50 rounded-3xl border border-purple-100 flex items-start space-x-4 rtl:space-x-reverse shadow-sm"
                    >
                      <div className="p-2 bg-purple-600 text-white rounded-xl mt-1 shrink-0 shadow-lg shadow-purple-200">
                        <Sparkles size={16} />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-purple-900 mb-1 opacity-60">Gemini {language === 'ar' ? 'رؤية الذكاء الاصطناعي' : 'Market Insight'}</p>
                        {loadingInsight ? (
                          <div className="flex space-x-1 rtl:space-x-reverse mt-2">
                            <div className="w-1.5 h-1.5 bg-purple-300 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                            <div className="w-1.5 h-1.5 bg-purple-300 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                            <div className="w-1.5 h-1.5 bg-purple-300 rounded-full animate-bounce"></div>
                          </div>
                        ) : (
                          <p className="text-sm text-purple-800 font-bold leading-relaxed italic">
                            "{taskInsight}"
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="task-complete"
              initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
              animate={{ 
                scale: 1, 
                opacity: 1, 
                rotate: 0,
                transition: { 
                  type: "spring", 
                  damping: 12, 
                  stiffness: 100 
                } 
              }}
              className="flex flex-col items-center text-center space-y-8 relative"
            >
              <ConfettiBurst />
              
              <div className="relative">
                {/* Glowing Pulse Background */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ 
                    opacity: [0.1, 0.3, 0.1],
                    scale: [1, 1.4, 1],
                  }}
                  transition={{ 
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute inset-0 bg-green-400 rounded-full blur-[60px]"
                />
                
                <div className="w-40 h-40 bg-green-50 text-green-600 rounded-full flex items-center justify-center shadow-inner relative z-10">
                  <CheckCircle2 size={80} />
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.5, 1] }}
                    transition={{ delay: 0.3 }}
                    className="absolute -top-2 -right-2 rtl:-left-2 rtl:-right-auto bg-yellow-400 text-[#141414] p-3 rounded-2xl shadow-lg"
                  >
                    <Coins size={24} />
                  </motion.div>
                </div>
              </div>

              <div className="space-y-2">
                <motion.h3 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-4xl font-bold tracking-tighter"
                >
                  {t('taskSuccess')}
                </motion.h3>
                <div className="space-y-3">
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="text-[#666] font-medium text-lg bg-[#F5F5F5] px-6 py-4 rounded-[2rem] inline-block w-full border border-[#E5E5E5]"
                  >
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold uppercase tracking-widest text-[#999]">{language === 'ar' ? 'إجمالي الربح' : 'Total Profit'}</span>
                        <span className="text-green-600 font-bold">+${lastReward.toFixed(2)} USDT</span>
                      </div>
                      {isMembershipActive ? (
                         <div className="flex items-center justify-between pt-2 border-t border-[#EEF]">
                           <span className="text-sm font-bold uppercase tracking-widest text-blue-500">
                             {language === 'ar' ? 'مكافأة العضوية' : 'Membership Boost'} (V{user.membership_level})
                           </span>
                           <span className="text-blue-600 font-bold">{currentMultiplier}x</span>
                         </div>
                      ) : null}
                      {lastIqdReward > 0 && (
                        <div className="flex items-center justify-between pt-2 border-t border-[#EEF]">
                          <span className="text-sm font-bold uppercase tracking-widest text-orange-500">
                            {language === 'ar' ? 'مكافأة الدينار' : 'IQD Daily Bonus'}
                          </span>
                          <span className="text-orange-600 font-bold">+{lastIqdReward.toLocaleString()} IQD</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              </div>

              <motion.button
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.8 }}
                onClick={() => setComplete(false)}
                className="px-8 py-5 bg-[#141414] text-white rounded-2xl font-bold flex items-center space-x-2 rtl:space-x-reverse transition-all hover:scale-105 active:scale-95 shadow-xl shadow-black/10"
              >
                <RotateCcw size={20} />
                <span>{t('nextTask')}</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Confirmation Modal */}
        <AnimatePresence>
          {showConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-white/95 backdrop-blur-md flex items-center justify-center p-8"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="w-full max-w-sm space-y-8"
              >
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-[#141414] text-white shadow-2xl shadow-black/20 mb-2">
                    <Sparkles size={32} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-3xl font-extrabold tracking-tight">{t('confirmTask')}</h3>
                    <p className="text-sm font-medium text-[#999] px-4">
                      {t('confirmTaskDesc')}
                    </p>
                  </div>
                </div>

                <motion.div
                  initial={{ x: -30, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="bg-[#141414] rounded-[2.5rem] p-8 text-white relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Coins size={120} />
                  </div>
                  
                  <div className="relative z-10 text-center space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#999]">{t('rewardShort')}</span>
                    <div className="text-5xl font-black tracking-tighter text-green-400">
                      ${totalEstimatedReward.toFixed(2)}
                      <span className="text-sm ml-1 opacity-60">USDT</span>
                    </div>
                    {isMembershipActive ? (
                      <div className="inline-flex items-center space-x-2 bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-blue-500/30 mt-2">
                         <span>V{user.membership_level} BOOST</span>
                         <span className="w-1 h-1 rounded-full bg-blue-400" />
                         <span>{currentMultiplier}X</span>
                      </div>
                    ) : null}
                  </div>
                </motion.div>

                <motion.div 
                  initial={{ x: 30, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="grid grid-cols-2 gap-4"
                >
                   <div className="bg-[#F5F5F5] p-5 rounded-3xl border border-[#E5E5E5] text-center space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#999]">{t('task')}</span>
                      <p className="font-bold text-[#141414]">{currentTask.name}</p>
                   </div>
                   <div className="bg-[#F5F5F5] p-5 rounded-3xl border border-[#E5E5E5] text-center space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#999]">{t('timeShort')}</span>
                      <p className="font-bold text-[#141414]">{selectedDiff?.time} {t('seconds')}</p>
                   </div>
                </motion.div>

                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="space-y-3"
                >
                  <button
                    onClick={startTask}
                    className="w-full py-5 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-black/10"
                  >
                    {t('startNow')}
                  </button>
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="w-full py-4 text-[#666] font-bold hover:text-[#141414] transition-colors"
                  >
                    {t('cancel')}
                  </button>
                </motion.div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="bg-orange-50 border border-orange-100 p-6 rounded-3xl flex items-start space-x-4 rtl:space-x-reverse">
        <div className="p-2 bg-orange-100/50 rounded-xl text-orange-600 shrink-0">
          <Sparkles size={20} />
        </div>
        <div>
          <h4 className="font-bold text-orange-800 mb-1">{t('notice')}:</h4>
          <p className="text-sm text-orange-700 font-medium">
            {t('noticeDesc')}
          </p>
        </div>
      </div>
    </div>
  );
}
