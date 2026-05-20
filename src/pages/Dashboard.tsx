import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, CheckCircle, TrendingUp, Shield, Copy, Check, Send, X, Clock, CheckCircle2, XCircle, History, Headset, ArrowRight, Gift } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Dashboard() {
  const { user, token } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<any>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositCurrency, setDepositCurrency] = useState<'USDT' | 'IQD'>('USDT');
  const [depositMethod, setDepositMethod] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deposits, setDeposits] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => setSettings(data));
    
    if (token) {
      fetch('/api/deposits', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setDeposits(data));
    }
  }, [token]);

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/deposits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(depositAmount),
          currency: depositCurrency,
          method: depositMethod,
          transactionId
        })
      });

      if (res.ok) {
        alert(t('depositRequested'));
        setShowDepositModal(false);
        setDepositAmount('');
        setTransactionId('');
        // Refresh deposits
        const dRes = await fetch('/api/deposits', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const dData = await dRes.json();
        setDeposits(dData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const stats = [
    { name: t('usdtBalance'), value: `$${user?.balance?.toFixed(2) || '0.00'}`, icon: Wallet, color: 'bg-blue-50 text-blue-600' },
    { name: t('iqdBalance'), value: `${user?.iqd_balance?.toLocaleString() || '0'} IQD`, icon: Wallet, color: 'bg-orange-50 text-orange-600' },
    { name: t('membership'), value: user?.membership_level ? `V${user.membership_level}` : 'NONE', icon: Shield, color: 'bg-purple-50 text-purple-600' },
    { name: t('vipLevel'), value: `LV ${user?.vipLevel || 1}`, icon: Shield, color: 'bg-green-50 text-green-600' },
  ];

  const depositMethods = [
    { key: 'usdtWalletAddress', label: t('usdtAddress'), icon: Shield },
    { key: 'zainCash', label: t('zainCash'), icon: Wallet },
    { key: 'masterCard', label: t('masterCard'), icon: Wallet },
    { key: 'fib', label: t('fib'), icon: Wallet },
    { key: 'asiaCell', label: t('asiaCell'), icon: Wallet },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('overview')}</h2>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <p className="text-[#666] font-medium">{t('welcomeBack')}, {user?.username}</p>
            <div className="flex items-center space-x-2 rtl:space-x-reverse bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-100 text-[10px] font-black uppercase tracking-widest shadow-sm">
              <Shield size={12} className="text-emerald-500" />
              <span>{t('securityCode')}: {user?.user_code}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm font-bold bg-white px-4 py-2 rounded-xl border border-[#E5E5E5]">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
          <span className="text-[#666] uppercase tracking-wider">{t('systemOnline')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl border border-[#E5E5E5] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
          >
            <div className={cn("inline-flex p-3 rounded-2xl mb-4", stat.color)}>
              <stat.icon size={24} />
            </div>
            <p className="text-xs font-bold text-[#999] uppercase tracking-widest">{stat.name}</p>
            <h3 className="text-3xl font-bold mt-1 tracking-tight">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      {/* Referral Program Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-purple-650 bg-gradient-to-br from-purple-900 to-indigo-950 text-white p-8 rounded-[2.5rem] shadow-xl border border-purple-800/30 relative overflow-hidden group"
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center space-x-2 rtl:space-x-reverse px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full border border-purple-500/30 text-[10px] font-black uppercase tracking-widest leading-relaxed">
              <Gift size={12} className="text-purple-300" />
              <span>{t('referralHeader')}</span>
            </div>
            <h3 className="text-2xl font-bold tracking-tight">{t('referralBonusTitle')}</h3>
            <p className="text-purple-200/80 text-sm font-medium leading-relaxed">
              {t('referralBonusDesc')}
            </p>
          </div>

          <div className="space-y-2 w-full md:w-96">
            <label className="text-[10px] font-bold uppercase tracking-widest text-purple-300 ml-1 block">
              {t('referralLink')}
            </label>
            <div className="flex items-center space-x-2 rtl:space-x-reverse bg-white/10 p-4 rounded-2xl border border-white/5 backdrop-blur-sm hover:border-white/20 transition-all">
              <span className="flex-1 font-mono text-xs truncate text-purple-100 select-all">
                {`${window.location.origin}/login?ref=${user?.user_code || ''}`}
              </span>
              <button
                onClick={() => copyToClipboard('referral_link', `${window.location.origin}/login?ref=${user?.user_code || ''}`)}
                className="p-2.5 hover:bg-white/10 rounded-xl transition-all active:scale-90 text-white shrink-0"
                title={t('copyReferralLink')}
              >
                {copiedKey === 'referral_link' ? (
                  <Check size={18} className="text-green-400 animate-bounce" />
                ) : (
                  <Copy size={18} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/20 blur-[80px] rounded-full -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-500/15 blur-[80px] rounded-full -ml-16 -mb-16"></div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Deposit Card */}
        <div className="bg-[#141414] text-white p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
          <div className="relative z-10">
            <h3 className="text-2xl font-bold tracking-tight mb-2">{t('localDeposit')}</h3>
            <p className="text-white/60 font-medium mb-8 max-w-sm">
              {t('localDepositDesc')}
            </p>
            
            <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {depositMethods.map((method) => (
                <div key={method.key} className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-white/40">{method.label}</label>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse bg-white/10 p-4 rounded-2xl border border-white/5 backdrop-blur-sm group-hover:border-white/20 transition-all">
                    <code className="flex-1 font-mono text-sm break-all text-white/90">{settings[method.key] || '...'}</code>
                    <button 
                      onClick={() => copyToClipboard(method.key, settings[method.key])}
                      className="p-2 hover:bg-white/10 rounded-xl transition-all active:scale-90"
                    >
                      {copiedKey === method.key ? <Check size={18} className="text-green-400" /> : <Copy size={18} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col space-y-4">
              <button 
                onClick={() => setShowDepositModal(true)}
                className="w-full py-4 bg-white text-[#141414] rounded-2xl font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse shadow-xl shadow-white/5"
              >
                <Send size={18} />
                <span>{t('informPaid')}</span>
              </button>

              <div className="flex items-center space-x-2 rtl:space-x-reverse text-[10px] font-bold uppercase tracking-tighter text-white/40">
                <Shield size={14} />
                <span>{t('secureGateway')}</span>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] rounded-full -mr-20 -mt-20"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 blur-[100px] rounded-full -ml-20 -mb-20"></div>
        </div>

        {/* Info Card or Deposit History */}
        <div className="bg-white p-8 rounded-[2.5rem] border border-[#E5E5E5] flex flex-col space-y-6 overflow-hidden">
          {deposits.length > 0 ? (
            <div className="flex-1 flex flex-col min-h-0">
               <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <History size={20} />
                  </div>
                  <h3 className="text-xl font-bold">{t('depositHistory')}</h3>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {deposits.map((d, i) => (
                  <motion.div
                    key={d.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="p-4 bg-[#F8F8F8] rounded-2xl border border-[#F0F0F0] flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-sm">
                        {d.currency === 'USDT' ? '$' : ''}{d.amount.toLocaleString()} <span className="text-[10px] text-[#999]">{d.currency}</span>
                      </p>
                      <p className="text-[10px] text-[#999] font-medium uppercase">{d.method}</p>
                    </div>
                    <div className={cn(
                      "flex items-center space-x-1 rtl:space-x-reverse px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                      d.status === 'completed' ? "bg-green-50 text-green-600" : d.status === 'failed' ? "bg-red-50 text-red-600" : "bg-orange-50 text-orange-600"
                    )}>
                      {d.status === 'completed' ? <CheckCircle2 size={12} /> : d.status === 'failed' ? <XCircle size={12} /> : <Clock size={12} />}
                      <span>{t(d.status)}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-6">
                  <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                    <TrendingUp size={20} />
                  </div>
                  <h3 className="text-xl font-bold">{t('upcomingBenefits')}</h3>
                </div>
                <ul className="space-y-4">
                  {[
                    { title: 'VIP Level Up', desc: 'Reach Level 2 to double your daily tasks' },
                    { title: 'New Task Partners', desc: 'High-paying social media tasks coming soon' },
                    { title: 'Weekly Ranking', desc: 'Earn bonuses for being a top tasker' }
                  ].map((item, id) => (
                    <li key={id} className="flex items-start space-x-3 rtl:space-x-reverse">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#141414] mt-2"></div>
                      <div>
                        <p className="font-bold text-sm">{item.title}</p>
                        <p className="text-xs text-[#666] font-medium">{item.desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="flex-1 flex flex-col justify-end space-y-4">
                <button 
                  onClick={() => navigate('/membership')}
                  className="w-full py-4 bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#141414] rounded-2xl font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center space-x-2 rtl:space-x-reverse"
                >
                  <span>{t('upgradeMembership')}</span>
                  <ArrowRight size={16} className="rtl:rotate-180" />
                </button>

                <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between group cursor-pointer" onClick={() => window.open('https://t.me/QIl_Qll', '_blank')}>
                   <div className="flex items-center space-x-3 rtl:space-x-reverse">
                     <div className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-200">
                        <Headset size={18} />
                     </div>
                     <div>
                        <p className="text-xs font-black text-blue-900 uppercase tracking-tight">{language === 'ar' ? 'الدعم الفني' : 'Direct Support'}</p>
                        <p className="text-[10px] text-blue-700 font-bold opacity-70">@QIl_Qll (Telegram)</p>
                     </div>
                   </div>
                   <ArrowRight size={14} className="text-blue-400 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Deposit Modal */}
      <AnimatePresence>
        {showDepositModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDepositModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-8 overflow-hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <div className="p-3 bg-[#141414] text-white rounded-2xl">
                    <Send size={24} />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">{t('submitDeposit')}</h3>
                </div>
                <button 
                  onClick={() => setShowDepositModal(false)}
                  className="p-2 hover:bg-[#F5F5F5] rounded-xl transition-all"
                >
                  <X />
                </button>
              </div>

              <p className="text-[#666] font-medium text-sm mb-8 leading-relaxed">
                {t('depositDesc')}
              </p>

              <form onSubmit={handleDepositSubmit} className="space-y-6">
                <div className="grid grid-cols-2 gap-3 p-1 bg-[#F5F5F5] rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setDepositCurrency('USDT')}
                    className={cn(
                      "py-2.5 rounded-xl font-bold text-sm transition-all",
                      depositCurrency === 'USDT' ? "bg-white text-[#141414] shadow-sm" : "text-[#999] hover:text-[#666]"
                    )}
                  >
                    USDT
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepositCurrency('IQD')}
                    className={cn(
                      "py-2.5 rounded-xl font-bold text-sm transition-all",
                      depositCurrency === 'IQD' ? "bg-white text-[#141414] shadow-sm" : "text-[#999] hover:text-[#666]"
                    )}
                  >
                    IQD
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#999] ml-1">{t('amount')}</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-14 px-4 bg-[#F5F5F5] border-none rounded-2xl font-bold placeholder:text-[#999] focus:ring-2 focus:ring-[#141414] transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#999] ml-1">{t('method')}</label>
                  <select
                    required
                    value={depositMethod}
                    onChange={(e) => setDepositMethod(e.target.value)}
                    className="w-full h-14 px-4 bg-[#F5F5F5] border-none rounded-2xl font-bold appearance-none focus:ring-2 focus:ring-[#141414] transition-all"
                  >
                    <option value="">Select Method</option>
                    <option value="USDT (TRC20)">USDT (TRC20)</option>
                    <option value="Zain Cash">Zain Cash</option>
                    <option value="MasterCard">MasterCard</option>
                    <option value="FIB">FIB</option>
                    <option value="AsiaCell">AsiaCell</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#999] ml-1">{t('transactionId')}</label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Enter ID or Reference"
                    className="w-full h-14 px-4 bg-[#F5F5F5] border-none rounded-2xl font-bold placeholder:text-[#999] focus:ring-2 focus:ring-[#141414] transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={cn(
                    "w-full h-16 rounded-2xl font-black text-lg transition-all shadow-xl shadow-black/5 flex items-center justify-center uppercase tracking-widest",
                    isSubmitting ? "bg-[#F5F5F5] text-[#999]" : "bg-[#141414] text-white hover:scale-[1.02] active:scale-[0.98]"
                  )}
                >
                  {isSubmitting ? t('processing') : t('submitDeposit')}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
