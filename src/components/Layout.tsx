import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, ShieldCheck, LogOut, Menu, X, Globe, ArrowDownToLine, Headset } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);

  const navItems = [
    { name: t('dashboard'), path: '/', icon: LayoutDashboard },
    { name: t('tasks'), path: '/tasks', icon: CheckSquare },
    { name: t('membership'), path: '/membership', icon: ShieldCheck },
    { name: t('withdraw'), path: '/withdrawals', icon: ArrowDownToLine },
  ];

  if (user?.role === 'admin') {
    navItems.push({ name: t('admin'), path: '/admin', icon: ShieldCheck });
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] font-sans text-[#141414]">
      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-[#E5E5E5] sticky top-0 z-50">
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <img src="/src/assets/images/flosna_logo_1779197327449.png" alt="Flosna Logo" className="w-8 h-8 rounded-lg shadow-sm" />
          <h1 className="text-xl font-bold tracking-tight">{t('appName')}</h1>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <button onClick={toggleLanguage} className="p-2 text-[#666] hover:text-[#141414]">
            <Globe size={20} />
          </button>
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2">
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 h-screen sticky top-0 bg-white border-r border-[#E5E5E5]">
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center space-x-2 rtl:space-x-reverse shrink-0">
              <img src="/src/assets/images/flosna_logo_1779197327449.png" alt="Flosna Logo" className="w-8 h-8 rounded-lg shadow-sm" />
              <h1 className="text-xl font-bold tracking-tighter">{t('appName')}</h1>
            </div>
            <button onClick={toggleLanguage} className="p-2 text-[#666] hover:bg-[#F5F5F5] rounded-xl transition-all">
              <Globe size={18} />
            </button>
          </div>
          <nav className="flex-1 px-4 space-y-2 mt-4">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center space-x-3 rtl:space-x-reverse px-4 py-3 rounded-xl transition-all duration-200",
                  location.pathname === item.path 
                    ? "bg-[#141414] text-white shadow-lg shadow-black/10" 
                    : "text-[#666] hover:bg-[#F5F5F5] hover:text-[#141414]"
                )}
              >
                <item.icon size={20} />
                <span className="font-medium">{item.name}</span>
              </Link>
            ))}
          </nav>
          <div className="p-4 border-t border-[#E5E5E5]">
            <button 
              onClick={handleLogout}
              className="flex items-center space-x-3 rtl:space-x-reverse px-4 py-3 w-full text-red-600 hover:bg-red-50 rounded-xl transition-colors"
            >
              <LogOut size={20} />
              <span className="font-medium">{t('logout')}</span>
            </button>
          </div>
        </aside>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, x: language === 'ar' ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: language === 'ar' ? 20 : -20 }}
              className="lg:hidden fixed inset-0 z-40 bg-white"
            >
              <div className="flex flex-col h-full pt-20 px-6 pb-6">
                <nav className="flex-1 space-y-4">
                  {navItems.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMenuOpen(false)}
                      className={cn(
                        "flex items-center space-x-4 rtl:space-x-reverse p-4 rounded-2xl text-lg font-medium",
                        location.pathname === item.path ? "bg-[#141414] text-white" : "text-[#666]"
                      )}
                    >
                      <item.icon size={24} />
                      <span>{item.name}</span>
                    </Link>
                  ))}
                </nav>
                <button 
                  onClick={handleLogout}
                  className="flex items-center space-x-4 rtl:space-x-reverse p-4 rounded-2xl text-lg font-medium text-red-600"
                >
                  <LogOut size={24} />
                  <span>{t('logout')}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>

      {/* Floating Support Button */}
      <motion.a
        href="https://t.me/QIl_Qll"
        target="_blank"
        rel="noopener noreferrer"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-6 left-6 z-[100] flex items-center justify-center w-14 h-14 bg-[#0088cc] text-white shadow-2xl shadow-blue-500/20 group transition-all duration-300"
        style={{ borderRadius: '1.25rem' }}
      >
        <Headset size={28} />
        <div className="absolute left-full ml-3 px-3 py-1.5 bg-[#141414] text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-white/10">
          {language === 'ar' ? 'الدعم الفني' : 'Technical Support'}
        </div>
      </motion.a>
    </div>
  );
}
