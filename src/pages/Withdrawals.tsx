import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import { Wallet, History, ArrowDownToLine, Clock, CheckCircle2, XCircle, ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';

interface Withdrawal {
  id: number;
  amount: number;
  currency: string;
  method: string;
  address: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
}

export default function Withdrawals() {
  const { user, token, refreshUser } = useAuth();
  const { t, language } = useLanguage();
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<'USDT' | 'IQD'>('USDT');
  const [method, setMethod] = useState('');
  const [address, setAddress] = useState('');
  const [limits, setLimits] = useState<any>({
    withdrawLimitPerTxUsdt: 10,
    withdrawLimitDailyUsdt: 10,
    withdrawLimitPerTxIqd: 15000,
    withdrawLimitDailyIqd: 15000
  });

  const fetchWithdrawals = async () => {
    try {
      const res = await fetch('/api/withdrawals', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setWithdrawals(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setLimits({
          withdrawLimitPerTxUsdt: parseFloat(data.withdrawLimitPerTxUsdt || '10'),
          withdrawLimitDailyUsdt: parseFloat(data.withdrawLimitDailyUsdt || '10'),
          withdrawLimitPerTxIqd: parseFloat(data.withdrawLimitPerTxIqd || '15000'),
          withdrawLimitDailyIqd: parseFloat(data.withdrawLimitDailyIqd || '15000'),
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchWithdrawals();
    fetchSettings();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !method || !address) return;

    const withdrawAmount = parseFloat(amount);
    const limitPerTx = currency === 'USDT' ? limits.withdrawLimitPerTxUsdt : limits.withdrawLimitPerTxIqd;
    const limitDaily = currency === 'USDT' ? limits.withdrawLimitDailyUsdt : limits.withdrawLimitDailyIqd;

    if (withdrawAmount < limitPerTx) {
      alert(
        language === 'ar'
          ? `الحد الأدنى لطلب السحب الواحد هو ${limitPerTx.toLocaleString()} ${currency}`
          : `Minimum withdrawal amount is ${currency === 'USDT' ? '$' : ''}${limitPerTx.toLocaleString()} ${currency}`
      );
      return;
    }

    const todayDateStr = new Date().toDateString();
    const todayTotal = withdrawals
      .filter((w) => w.currency === currency && w.status !== 'failed' && new Date(w.createdAt).toDateString() === todayDateStr)
      .reduce((sum, w) => sum + w.amount, 0);

    if (todayTotal + withdrawAmount > limitDaily) {
      alert(
        language === 'ar'
          ? `يتجاوز هذا الطلب حد السحب اليومي البالغ ${limitDaily.toLocaleString()} ${currency}. المتبقي المسموح به اليوم: ${Math.max(0, limitDaily - todayTotal).toLocaleString()} ${currency}`
          : `Request exceeds daily withdrawal limit of ${currency === 'USDT' ? '$' : ''}${limitDaily.toLocaleString()} ${currency}. Remaining allowed today: ${currency === 'USDT' ? '$' : ''}${Math.max(0, limitDaily - todayTotal).toLocaleString()} ${currency}`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: withdrawAmount,
          currency,
          method,
          address
        })
      });

      if (res.ok) {
        alert(t('withdrawalRequested'));
        setAmount('');
        setAddress('');
        await fetchWithdrawals();
        await refreshUser();
      } else {
        const data = await res.json();
        alert(data.error || 'Withdrawal failed');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50';
      case 'failed': return 'text-red-600 bg-red-50';
      default: return 'text-orange-600 bg-orange-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 size={16} />;
      case 'failed': return <XCircle size={16} />;
      default: return <Clock size={16} />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 pb-12">
      <div className="text-center">
        <h2 className="text-4xl font-bold tracking-tight mb-2">{t('withdraw')}</h2>
        <p className="text-[#666] font-medium text-lg">{t('withdrawDesc')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Withdrawal Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-8 rounded-[2.5rem] border border-[#E5E5E5] shadow-sm space-y-8"
        >
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-3 bg-[#141414] text-white rounded-2xl">
              <ArrowDownToLine size={24} />
            </div>
            <h3 className="text-2xl font-bold">{t('submitWithdrawal')}</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
               {/* Currency Toggle */}
               <div className="grid grid-cols-2 gap-3 p-1 bg-[#F5F5F5] rounded-2xl">
                <button
                  type="button"
                  onClick={() => setCurrency('USDT')}
                  className={cn(
                    "py-2.5 rounded-xl font-bold text-sm transition-all",
                    currency === 'USDT' ? "bg-white text-[#141414] shadow-sm" : "text-[#999] hover:text-[#666]"
                  )}
                >
                  USDT
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('IQD')}
                  className={cn(
                    "py-2.5 rounded-xl font-bold text-sm transition-all",
                    currency === 'IQD' ? "bg-white text-[#141414] shadow-sm" : "text-[#999] hover:text-[#666]"
                  )}
                >
                  IQD
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#999] ml-1">{t('amountToWithdraw')}</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-14 pl-12 pr-4 bg-[#F5F5F5] border-none rounded-2xl font-bold placeholder:text-[#999] focus:ring-2 focus:ring-[#141414] transition-all"
                  />
                  <Wallet className="absolute left-4 top-1/2 -translate-y-1/2 text-[#999]" size={20} />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-[#999]">{currency}</span>
                </div>
                <div className="flex flex-col sm:flex-row justify-between text-[10px] font-bold text-[#999] ml-1 space-y-1 sm:space-y-0">
                  <span>
                    {t('balance')}: {currency === 'USDT' ? `$${user?.balance?.toFixed(2)}` : `${user?.iqd_balance?.toLocaleString()} IQD`}
                  </span>
                  <span>
                    {language === 'ar' ? 'سقف السحب (الحد الأدنى للعملية / السقف اليومي)' : 'Withdrawal Limits (Min Per Tx / Daily Limit)'}: {currency === 'USDT' ? `$${limits.withdrawLimitPerTxUsdt} / $${limits.withdrawLimitDailyUsdt}` : `${limits.withdrawLimitPerTxIqd.toLocaleString()} / ${limits.withdrawLimitDailyIqd.toLocaleString()} IQD`}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#999] ml-1">{t('withdrawalMethod')}</label>
                <div className="relative">
                  <select
                    required
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full h-14 px-4 bg-[#F5F5F5] border-none rounded-2xl font-bold appearance-none focus:ring-2 focus:ring-[#141414] transition-all"
                  >
                    <option value="">Select Method</option>
                    <option value="USDT (TRC20)">USDT (TRC20)</option>
                    <option value="Zain Cash">Zain Cash</option>
                    <option value="MasterCard">MasterCard</option>
                    <option value="FIB">FIB</option>
                    <option value="AsiaCell">AsiaCell</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[#999] pointer-events-none" size={20} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-[#999] ml-1">{t('walletAddress')}</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter address or number"
                  className="w-full h-14 px-4 bg-[#F5F5F5] border-none rounded-2xl font-bold placeholder:text-[#999] focus:ring-2 focus:ring-[#141414] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "w-full h-16 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-black/5 flex items-center justify-center",
                isSubmitting ? "bg-[#F5F5F5] text-[#999]" : "bg-[#141414] text-white hover:scale-[1.02] active:scale-[0.98]"
              )}
            >
              {isSubmitting ? t('processing') : t('submitWithdrawal')}
            </button>
          </form>
        </motion.div>

        {/* History List */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-8 rounded-[2.5rem] border border-[#E5E5E5] shadow-sm space-y-8"
        >
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-3 bg-[#F5F5F5] text-[#141414] rounded-2xl">
              <History size={24} />
            </div>
            <h3 className="text-2xl font-bold">{t('withdrawHistory')}</h3>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4 opacity-50">
                <div className="w-12 h-12 border-4 border-[#F5F5F5] border-t-[#141414] rounded-full animate-spin" />
                <p className="font-bold text-sm uppercase tracking-widest">{t('processing')}...</p>
              </div>
            ) : withdrawals.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3 opacity-30 text-center">
                <History size={48} />
                <p className="font-bold text-sm uppercase tracking-widest">No Withdrawals Yet</p>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {withdrawals.map((w, idx) => (
                  <motion.div
                    key={w.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-5 bg-[#F8F8F8] rounded-[1.5rem] border border-[#F0F0F0] space-y-3"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <p className="font-bold text-lg">
                          {w.currency === 'USDT' ? '$' : ''}{w.amount.toLocaleString()} <span className="text-xs text-[#999]">{w.currency}</span>
                        </p>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-[#999]">
                          {new Date(w.createdAt).toLocaleDateString(language === 'ar' ? 'ar-IQ' : 'en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <div className={cn(
                        "flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                        getStatusColor(w.status)
                      )}>
                        {getStatusIcon(w.status)}
                        <span>{t(w.status)}</span>
                      </div>
                    </div>
                    
                    <div className="pt-3 border-t border-[#EEE] flex justify-between items-center text-[11px] font-bold text-[#666]">
                      <span>{w.method}</span>
                      <span className="bg-white px-2 py-0.5 rounded border border-[#EEE]">{w.address}</span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
