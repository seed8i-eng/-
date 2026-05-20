import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { User } from '../types';
import { Shield, Search, Edit3, Save, X, Wallet, Users, ArrowDownToLine, ArrowUpToLine, Check, XCircle, Clock, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Admin() {
  const { token } = useAuth();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'users' | 'deposits' | 'withdrawals'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editBalance, setEditBalance] = useState('');
  const [editIqdBalance, setEditIqdBalance] = useState('');
  const [settings, setSettings] = useState<any>({
    usdtWalletAddress: '',
    zainCash: '',
    masterCard: '',
    fib: '',
    asiaCell: '',
    withdrawLimitPerTxUsdt: '',
    withdrawLimitDailyUsdt: '',
    withdrawLimitPerTxIqd: '',
    withdrawLimitDailyIqd: '',
  });
  const [loading, setLoading] = useState(true);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'users') {
        const uRes = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } });
        const uData = await uRes.json();
        setUsers(uData);

        const sRes = await fetch('/api/settings');
        const sData = await sRes.json();
        setSettings(sData);
      } else if (activeTab === 'deposits') {
        const dRes = await fetch('/api/admin/deposits', { headers: { Authorization: `Bearer ${token}` } });
        const dData = await dRes.json();
        setDeposits(dData);
      } else if (activeTab === 'withdrawals') {
        const wRes = await fetch('/api/admin/withdrawals', { headers: { Authorization: `Bearer ${token}` } });
        const wData = await wRes.json();
        setWithdrawals(wData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (type: 'deposits' | 'withdrawals', id: number, status: string) => {
    try {
      const res = await fetch(`/api/admin/${type}/${id}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateBalance = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/users/${id}/balance`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          balance: parseFloat(editBalance),
          iqdBalance: parseFloat(editIqdBalance)
        })
      });
      if (res.ok) {
        setEditingId(null);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        alert('Settings updated successfully');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredUsers = users.filter(u => u.username.toLowerCase().includes(search.toLowerCase()));

  const settingsFields = [
    { key: 'usdtWalletAddress', label: t('usdtAddress') },
    { key: 'zainCash', label: t('zainCash') },
    { key: 'masterCard', label: t('masterCard') },
    { key: 'fib', label: t('fib') },
    { key: 'asiaCell', label: t('asiaCell') },
    { key: 'withdrawLimitPerTxUsdt', label: t('withdrawLimitPerTxUsdt') },
    { key: 'withdrawLimitDailyUsdt', label: t('withdrawLimitDailyUsdt') },
    { key: 'withdrawLimitPerTxIqd', label: t('withdrawLimitPerTxIqd') },
    { key: 'withdrawLimitDailyIqd', label: t('withdrawLimitDailyIqd') },
  ];

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{t('adminControl')}</h2>
          <p className="text-[#666] font-medium mt-1">{t('adminDesc')}</p>
        </div>
        <div className="flex bg-white p-1 rounded-2xl border border-[#E5E5E5] self-start">
          {[
            { id: 'users', label: t('userDirectory'), icon: Users },
            { id: 'deposits', label: t('depositHistory'), icon: ArrowDownToLine },
            { id: 'withdrawals', label: t('withdrawHistory'), icon: ArrowUpToLine },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center space-x-2 rtl:space-x-reverse px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                activeTab === tab.id ? "bg-[#141414] text-white shadow-lg" : "text-[#999] hover:text-[#666]"
              )}
            >
              <tab.icon size={16} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Settings Panel - Only show on users tab */}
        {activeTab === 'users' && (
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl border border-[#E5E5E5] shadow-sm sticky top-24">
              <div className="flex items-center space-x-2 rtl:space-x-reverse mb-6">
                <Wallet size={20} className="text-[#141414]" />
                <h3 className="text-lg font-bold">{t('platformSettings')}</h3>
              </div>
              <div className="space-y-6">
                {settingsFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#999] mb-2 ml-1">{field.label}</label>
                    <input
                      type="text"
                      value={settings[field.key] || ''}
                      onChange={(e) => setSettings({ ...settings, [field.key]: e.target.value })}
                      className="w-full px-4 py-3 bg-[#F5F5F5] border-transparent rounded-xl focus:bg-white focus:border-[#141414] focus:ring-0 transition-all font-mono text-xs"
                    />
                  </div>
                ))}
                <button
                  onClick={handleUpdateSettings}
                  className="w-full py-4 bg-[#141414] text-white rounded-xl font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-black/5"
                >
                  {t('saveSettings')}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className={cn("space-y-6", activeTab === 'users' ? "lg:col-span-3" : "lg:col-span-4")}>
          <div className="bg-white rounded-3xl border border-[#E5E5E5] shadow-sm overflow-hidden text-[#141414]">
            <AnimatePresence mode="wait">
              {activeTab === 'users' ? (
                <motion.div
                  key="users-table"
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                >
                  <div className="p-6 border-b border-[#E5E5E5] flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <Users size={20} />
                      <h3 className="text-lg font-bold">{t('userDirectory')}</h3>
                    </div>
                    <div className="relative w-full sm:max-w-xs">
                      <Search size={16} className="absolute left-3 rtl:right-3 rtl:left-auto top-1/2 -translate-y-1/2 text-[#999]" />
                      <input
                        type="text"
                        placeholder={t('filterPlaceholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 rtl:pr-10 rtl:pl-4 py-2 bg-[#F5F5F5] border-transparent rounded-xl focus:bg-white focus:border-[#141414] focus:ring-0 transition-all text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left rtl:text-right">
                      <thead>
                        <tr className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-widest text-[#999]">
                          <th className="px-6 py-4">{t('user')}</th>
                          <th className="px-6 py-4">USDT</th>
                          <th className="px-6 py-4">IQD</th>
                          <th className="px-6 py-4">{t('tasks')}</th>
                          <th className="px-6 py-4">{t('status')}</th>
                          <th className="px-6 py-4 text-right rtl:text-left">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E5E5]">
                        {loading ? (
                          <tr><td colSpan={6} className="px-6 py-12 text-center text-[#666] font-medium tracking-widest uppercase text-[10px]">Loading...</td></tr>
                        ) : filteredUsers.length === 0 ? (
                          <tr><td colSpan={6} className="px-6 py-12 text-center text-[#666] font-medium">No users found</td></tr>
                        ) : filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-[#F9F9F9] transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                                <div className="w-10 h-10 rounded-full bg-[#141414] text-white flex items-center justify-center font-bold">
                                  {u.username[0].toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-bold">{u.username}</p>
                                  <p className="text-[10px] text-[#999] uppercase tracking-tighter flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                    <span>{t('joined')} {new Date(u.createdAt).toLocaleDateString()}</span>
                                    <span className="font-bold text-gray-500">Code: {u.user_code}</span>
                                    {u.referred_by && (
                                      <span className="text-purple-600 font-bold bg-purple-50 px-1.5 py-0.5 rounded-lg border border-purple-100">Ref by: {u.referred_by}</span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {editingId === u.id ? (
                                <input
                                  type="number"
                                  value={editBalance}
                                  onChange={(e) => setEditBalance(e.target.value)}
                                  className="w-20 px-2 py-1 bg-white border border-[#141414] rounded-lg text-xs font-bold"
                                  autoFocus
                                />
                              ) : (
                                <span className="font-mono font-bold text-blue-600">${u.balance.toFixed(2)}</span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {editingId === u.id ? (
                                <input
                                  type="number"
                                  value={editIqdBalance}
                                  onChange={(e) => setEditIqdBalance(e.target.value)}
                                  className="w-24 px-2 py-1 bg-white border border-[#141414] rounded-lg text-xs font-bold"
                                />
                              ) : (
                                <span className="font-mono font-bold text-orange-600">{u.iqd_balance.toLocaleString()}</span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-medium">{u.completedTasks}</td>
                            <td className="px-6 py-4">
                              <span className={cn(
                                "px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider",
                                u.role === 'admin' ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                              )}>
                                {u.role === 'admin' ? t('admin') : t('user')}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right rtl:text-left">
                              {editingId === u.id ? (
                                <div className="flex items-center justify-end rtl:justify-start space-x-1 rtl:space-x-reverse">
                                  <button onClick={() => handleUpdateBalance(u.id)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg"><Save size={18} /></button>
                                  <button onClick={() => setEditingId(null)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><X size={18} /></button>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => { 
                                    setEditingId(u.id); 
                                    setEditBalance(u.balance.toString());
                                    setEditIqdBalance(u.iqd_balance.toString());
                                  }}
                                  className="p-2 text-[#666] hover:bg-[#F5F5F5] rounded-lg transition-all"
                                >
                                  <Edit3 size={18} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="transactions-table"
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                >
                  <div className="p-6 border-b border-[#E5E5E5]">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      {activeTab === 'deposits' ? <ArrowDownToLine size={20} /> : <ArrowUpToLine size={20} />}
                      <h3 className="text-lg font-bold">{activeTab === 'deposits' ? t('depositHistory') : t('withdrawHistory')}</h3>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left rtl:text-right">
                      <thead>
                        <tr className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-widest text-[#999]">
                          <th className="px-6 py-4">{t('user')}</th>
                          <th className="px-6 py-4">{t('amount')}</th>
                          <th className="px-6 py-4">{t('method')}</th>
                          <th className="px-6 py-4">{activeTab === 'deposits' ? t('transactionId') : t('walletAddress')}</th>
                          <th className="px-6 py-4">{t('date')}</th>
                          <th className="px-6 py-4">{t('status')}</th>
                          <th className="px-6 py-4 text-right rtl:text-left">{t('actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E5E5]">
                        {loading ? (
                          <tr><td colSpan={7} className="px-6 py-12 text-center text-[#666] font-medium tracking-widest uppercase text-[10px]">Loading...</td></tr>
                        ) : (activeTab === 'deposits' ? deposits : withdrawals).length === 0 ? (
                          <tr><td colSpan={7} className="px-6 py-12 text-center text-[#666] font-medium">No records found</td></tr>
                        ) : (activeTab === 'deposits' ? deposits : withdrawals).map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#F9F9F9] transition-colors">
                            <td className="px-6 py-4 font-bold">{tx.username}</td>
                            <td className="px-6 py-4">
                              <span className="font-mono font-bold">
                                {tx.currency === 'USDT' ? '$' : ''}{tx.amount.toLocaleString()} <span className="text-[10px] text-[#999] uppercase">{tx.currency}</span>
                              </span>
                            </td>
                            <td className="px-6 py-4 font-medium text-xs">{tx.method}</td>
                            <td className="px-6 py-4">
                              <span className="bg-[#F5F5F5] px-2 py-1 rounded text-[10px] font-mono break-all max-w-[150px] inline-block">
                                {activeTab === 'deposits' ? tx.transactionId : tx.address}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-[10px] font-bold text-[#999] uppercase">
                               {new Date(tx.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">
                              <div className={cn(
                                "inline-flex items-center space-x-1 rtl:space-x-reverse px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                                tx.status === 'completed' ? "bg-green-50 text-green-600" : tx.status === 'failed' ? "bg-red-50 text-red-600" : "bg-orange-50 text-orange-600"
                              )}>
                                {tx.status === 'completed' ? <CheckCircle2 size={12} /> : tx.status === 'failed' ? <XCircle size={12} /> : <Clock size={12} />}
                                <span>{t(tx.status)}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right rtl:text-left">
                              {tx.status === 'pending' && (
                                <div className="flex items-center justify-end rtl:justify-start space-x-2 rtl:space-x-reverse">
                                  <button 
                                    onClick={() => handleUpdateStatus(activeTab as any, tx.id, 'completed')}
                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-all"
                                  >
                                    <Check size={18} />
                                  </button>
                                  <button 
                                    onClick={() => handleUpdateStatus(activeTab as any, tx.id, 'failed')}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                  >
                                    <X size={18} />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
