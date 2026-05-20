import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { motion } from 'motion/react';
import { Shield, Check, Star, Zap, Crown, Gem, Timer } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Membership() {
  const { user, token, refreshUser } = useAuth();
  const { t } = useLanguage();

  const plans = [
    { 
      level: 1, 
      name: 'V1', 
      price: 30000, 
      reward: 2000, 
      color: 'bg-blue-50 text-blue-600', 
      icon: Star,
      benefits: [t('v1Benefit1'), t('v1Benefit2'), t('v1Benefit3')]
    },
    { 
      level: 2, 
      name: 'V2', 
      price: 90000, 
      reward: 7000, 
      color: 'bg-green-50 text-green-600', 
      icon: Zap,
      benefits: [t('v2Benefit1'), t('v2Benefit2'), t('v2Benefit3')]
    },
    { 
      level: 3, 
      name: 'V3', 
      price: 180000, 
      reward: 13000, 
      color: 'bg-purple-50 text-purple-600', 
      icon: Crown,
      benefits: [t('v3Benefit1'), t('v3Benefit2'), t('v3Benefit3')]
    },
    { 
      level: 4, 
      name: 'V4', 
      price: 280000, 
      reward: 18000, 
      color: 'bg-orange-50 text-orange-600', 
      icon: Gem,
      benefits: [t('v4Benefit1'), t('v4Benefit2'), t('v4Benefit3')]
    },
    { 
      level: 5, 
      name: 'V5', 
      price: 350000, 
      reward: 20000, 
      color: 'bg-red-50 text-red-600', 
      icon: Shield,
      benefits: [t('v5Benefit1'), t('v5Benefit2'), t('v5Benefit3')]
    },
  ];

  const handlePurchase = async (level: number) => {
    try {
      const res = await fetch('/api/membership/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ level })
      });
      const data = await res.json();
      if (res.ok) {
        alert(t('purchaseSuccess'));
        await refreshUser();
      } else {
        alert(data.error || 'Purchase failed');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred');
    }
  };

  return (
    <div className="space-y-12 pb-12">
      <div className="text-center">
        <h2 className="text-4xl font-bold tracking-tight mb-2">{t('membershipPlans')}</h2>
        <p className="text-[#666] font-medium text-lg">Choose a plan that fits your productivity goals</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {plans.map((plan, index) => {
          const isActive = user?.membership_level === plan.level;
          return (
            <motion.div
              key={plan.level}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "bg-white p-8 rounded-[2.5rem] border transition-all relative overflow-hidden",
                isActive ? "border-[#141414] ring-1 ring-[#141414] shadow-xl" : "border-[#E5E5E5] hover:border-[#141414]/50 shadow-sm"
              )}
            >
              {isActive && (
                <div className="absolute top-6 right-6 flex items-center space-x-1 bg-[#141414] text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest rtl:space-x-reverse">
                  <Check size={12} />
                  <span>{t('currentPlan')}</span>
                </div>
              )}

              <div className={cn("inline-flex p-4 rounded-2xl mb-6", plan.color)}>
                <plan.icon size={32} />
              </div>

              <h3 className="text-3xl font-bold mb-1">{plan.name}</h3>
              <p className="text-[#666] text-sm font-medium mb-8">Professional Marketing Tier</p>

              <div className="space-y-6 mb-8">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#999]">{t('price')}</span>
                  <span className="text-xl font-bold">{plan.price.toLocaleString()} IQD</span>
                </div>
                
                <div className="pt-4 border-t border-dashed border-[#E5E5E5]">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#999] mb-3">{t('benefits')}</p>
                  <ul className="space-y-2">
                    {plan.benefits.map((benefit, bIndex) => (
                      <li key={bIndex} className="flex items-center space-x-2 rtl:space-x-reverse text-sm font-medium text-[#141414]">
                        <Check size={14} className="text-green-500 shrink-0" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-dashed border-[#E5E5E5]">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#999]">{t('duration')}</span>
                  <div className="flex items-center space-x-1 font-bold rtl:space-x-reverse">
                    <Timer size={16} className="text-[#141414]" />
                    <span>365 {t('days')}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handlePurchase(plan.level)}
                disabled={isActive || (user?.iqd_balance ?? 0) < plan.price}
                className={cn(
                  "w-full py-4 rounded-2xl font-bold text-lg transition-all",
                  isActive 
                    ? "bg-[#F5F5F5] text-[#999] cursor-not-allowed"
                    : (user?.iqd_balance ?? 0) >= plan.price
                      ? "bg-[#141414] text-white hover:scale-[1.02] shadow-lg shadow-black/10"
                      : "bg-[#F5F5F5] text-[#999] cursor-not-allowed"
                )}
              >
                {isActive ? t('active') : (user?.iqd_balance ?? 0) < plan.price ? t('insufficientIqd') : t('buyNow')}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
