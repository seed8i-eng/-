import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { motion } from 'motion/react';
import { LogIn, UserPlus, AlertCircle, Globe, Gift } from 'lucide-react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [userCode, setUserCode] = useState('');
  const [referredByStr, setReferredByStr] = useState(() => new URLSearchParams(window.location.search).get('ref') || '');
  const [error, setError] = useState('');
  const [successCode, setSuccessCode] = useState('');
  const { login } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessCode('');
    
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const body = isLogin ? { username, password, userCode } : { username, password, referredBy: referredByStr };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          login(data.token, data.user);
          navigate('/');
        } else {
          setIsLogin(true);
          setSuccessCode(data.userCode);
          setUsername('');
          setPassword('');
        }
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Connection failed');
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F5] p-4">
      <div className="absolute top-8 right-8 rtl:left-8 rtl:right-auto">
        <button 
          onClick={toggleLanguage}
          className="flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 bg-white rounded-xl border border-[#E5E5E5] text-sm font-bold text-[#666] hover:text-[#141414] transition-all shadow-sm"
        >
          <Globe size={18} />
          <span>{language === 'en' ? 'العربية' : 'English'}</span>
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 lg:p-10"
      >
        <div className="text-center mb-8">
          <div className="flex flex-col items-center justify-center space-y-4 mb-4">
            <img src="/src/assets/images/flosna_logo_1779197327449.png" alt="Flosna Logo" className="w-20 h-20 rounded-[2rem] shadow-2xl shadow-black/5" />
            <h1 className="text-4xl font-black tracking-tight">{t('appName')}</h1>
          </div>
          <p className="text-[#666] font-medium">
            {isLogin ? t('loginSubtitle') : t('signupSubtitle')}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl flex items-center space-x-2 rtl:space-x-reverse text-sm font-medium border border-red-100">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successCode && (
          <div className="mb-6 p-6 bg-emerald-50 text-emerald-700 rounded-3xl border border-emerald-100 space-y-3">
            <div className="flex items-center space-x-2 rtl:space-x-reverse font-bold">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t('registrationSuccess')}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl text-center shadow-inner border border-emerald-100/50">
              <span className="text-3xl font-black tracking-[0.3em] font-mono">{successCode}</span>
            </div>
            <p className="text-[10px] uppercase font-black tracking-widest text-emerald-600/70 text-center">
              {language === 'ar' ? 'يرجى حفظ هذا الكود لتسجيل الدخول' : 'PLEASE SAVE THIS CODE TO LOGIN'}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#999] mb-2 ml-1 rtl:mr-1 rtl:ml-0">{t('username')}</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-5 py-4 bg-[#F5F5F5] border-transparent rounded-2xl focus:bg-white focus:border-[#141414] focus:ring-0 transition-all font-medium"
              placeholder={t('username')}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#999] mb-2 ml-1 rtl:mr-1 rtl:ml-0">{t('password')}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-4 bg-[#F5F5F5] border-transparent rounded-2xl focus:bg-white focus:border-[#141414] focus:ring-0 transition-all font-medium"
              placeholder="••••••••"
            />
          </div>

          {isLogin ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
            >
              <label className="block text-xs font-bold uppercase tracking-widest text-[#999] mb-2 ml-1 rtl:mr-1 rtl:ml-0">{t('securityCode')}</label>
              <input
                type="text"
                required
                maxLength={6}
                value={userCode}
                onChange={(e) => setUserCode(e.target.value)}
                className="w-full px-5 py-4 bg-[#F5F5F5] border-transparent rounded-2xl focus:bg-white focus:border-[#141414] focus:ring-0 transition-all font-mono font-bold tracking-[0.5em] text-center text-lg"
                placeholder="000000"
              />
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-[#999] mb-2 ml-1 rtl:mr-1 rtl:ml-0">{t('referredByLabel')}</label>
                <input
                  type="text"
                  maxLength={6}
                  value={referredByStr}
                  onChange={(e) => setReferredByStr(e.target.value)}
                  className="w-full px-5 py-4 bg-[#F5F5F5] border-transparent rounded-2xl focus:bg-white focus:border-[#141414] focus:ring-0 transition-all font-mono font-bold tracking-[0.2em] text-center"
                  placeholder="000000"
                />
              </div>
              
              {referredByStr && referredByStr.trim().length === 6 && (
                <div className="p-4 bg-purple-50 text-purple-700 rounded-2xl border border-purple-100 flex items-start space-x-2 rtl:space-x-reverse text-xs font-bold leading-relaxed">
                  <Gift className="text-purple-500 shrink-0 mt-0.5" size={16} />
                  <span>{t('referralNote')}</span>
                </div>
              )}
            </motion.div>
          )}

          <button
            type="submit"
            className="w-full py-4 bg-[#141414] text-white rounded-2xl font-bold text-lg hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-black/10 flex items-center justify-center space-x-2 rtl:space-x-reverse"
          >
            <span>{isLogin ? t('login') : t('signup')}</span>
            {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
          </button>
        </form>

        <div className="mt-8 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm font-bold text-[#666] hover:text-[#141414] transition-colors"
          >
            {isLogin ? t('noAccount') : t('hasAccount')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
