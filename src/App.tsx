import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react';
import { 
  Home as HomeIcon, 
  CalendarDays, 
  Utensils, 
  Heart, 
  ChevronRight, 
  Calculator, 
  Clock, 
  Star, 
  ShoppingBag, 
  Leaf, 
  X, 
  Plus, 
  Minus, 
  Info, 
  LogIn, 
  Lock,
  Settings as SettingsIcon, 
  Trash2, 
  Save, 
  Edit2,
  CheckCircle2,
  User,
  MapPin,
  Phone,
  Palette,
  Search,
  Settings,
  RefreshCw,
  Loader2,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Target
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { MEALS as MOCK_MEALS } from './data/meals';
import { Meal, UserPreferences, MealCategory, DayPlan, CartItem, SavedPlan, UserSettings, Order } from './types';
import { dbService } from './services/dbService';
import { supabase, isSupabaseConfigured } from './lib/supabase';

// --- Shared Components ---

const Navbar = ({ activeTab, setActiveTab, cartCount, showAdmin }: { activeTab: string, setActiveTab: (t: string) => void, cartCount: number, showAdmin?: boolean }) => (
  <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 glass-card px-6 py-3 flex items-center gap-4 md:gap-8 max-w-[95vw] shadow-2xl">
    <NavItem icon={<HomeIcon size={20} />} label="Home" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
    <NavItem icon={<TrendingUp size={20} />} label="Trends" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
    <NavItem icon={<CalendarDays size={20} />} label="Plans" active={activeTab === 'planner'} onClick={() => setActiveTab('planner')} />
    <NavItem icon={<Utensils size={20} />} label="Menu" active={activeTab === 'menu'} onClick={() => setActiveTab('menu')} />
    <button onClick={() => setActiveTab('cart')} className={`relative flex flex-col items-center gap-1 transition-colors ${activeTab === 'cart' ? 'text-primary' : 'text-zinc-500'}`}>
      <motion.div 
        key={cartCount}
        animate={cartCount > 0 ? { scale: [1, 1.4, 1], rotate: [0, 10, -10, 0] } : {}} 
        className="relative"
      >
        <ShoppingBag size={20} />
        {cartCount > 0 && (
          <motion.span 
            initial={{ scale: 0 }} 
            animate={{ scale: 1 }} 
            className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[8px] font-bold w-3.5 h-3.5 flex items-center justify-center rounded-full border-2 border-white shadow-sm"
          >
            {cartCount}
          </motion.span>
        )}
      </motion.div>
      <span className="text-[8px] font-bold uppercase tracking-wider">Cart</span>
    </button>
    <NavItem icon={<User size={20} />} label="Account" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
  </nav>
);

const NavItem = ({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-colors ${active ? 'text-primary' : 'text-zinc-500'}`}>
    <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.9 }}>{icon}</motion.div>
    <span className="text-[9px] font-bold uppercase tracking-wider">{label}</span>
  </button>
);

const Modal = ({ isOpen, onClose, children }: { isOpen: boolean, onClose: () => void, children: React.ReactNode }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-zinc-900/40 backdrop-blur-sm" />
        <motion.div initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }} className="relative bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl overflow-y-auto max-h-[90vh]">
          {children}
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, confirmText = "Confirm", cancelText = "Cancel" }: { 
  isOpen: boolean, 
  title: string, 
  message: string, 
  onConfirm: () => void, 
  onCancel: () => void,
  confirmText?: string,
  cancelText?: string
}) => (
  <Modal isOpen={isOpen} onClose={onCancel}>
    <div className="p-8 flex flex-col gap-6">
      <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
        <Info size={32} />
      </div>
      <div>
        <h3 className="text-2xl font-bold mb-2">{title}</h3>
        <p className="text-zinc-500 text-sm leading-relaxed">{message}</p>
      </div>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 px-6 py-4 rounded-xl font-bold text-xs uppercase tracking-widest text-zinc-400 border border-zinc-100 hover:bg-zinc-50 transition-colors">
          {cancelText}
        </button>
        <button onClick={onConfirm} className="flex-1 btn-primary justify-center shadow-lg shadow-primary/20">
          {confirmText}
        </button>
      </div>
    </div>
  </Modal>
);

const AlertModal = ({ isOpen, title, message, onClose }: { 
  isOpen: boolean, 
  title: string, 
  message: string, 
  onClose: () => void 
}) => (
  <Modal isOpen={isOpen} onClose={onClose}>
    <div className="p-8 flex flex-col gap-6 items-center text-center">
      <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center text-white">
        <Info size={32} />
      </div>
      <div>
        <h3 className="text-2xl font-bold mb-2">{title}</h3>
        <p className="text-zinc-500 text-sm leading-relaxed">{message}</p>
      </div>
      <button onClick={onClose} className="w-full btn-primary justify-center py-4 text-xs font-black uppercase tracking-widest">
        Dismiss
      </button>
    </div>
  </Modal>
);

const Footer = () => (
  <footer className="mt-12 mb-24 border-t border-zinc-100 pt-12 text-center flex flex-col items-center gap-6 px-4">
    <div className="flex items-center gap-2 opacity-30 grayscale saturate-0 pointer-events-none">
       <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center text-white"><Utensils size={16} /></div>
       <span className="font-bold tracking-tight">BLESSING BOWL</span>
    </div>
    <div className="text-[10px] text-zinc-300 max-w-[240px] leading-relaxed">
      Designed for specifically for hard working students.<br/>
      © 2026 Blessing Bowl
    </div>
  </footer>
);

const DashboardPage = ({ orders }: { orders: Order[], key?: string }) => {
  const completedOrders = useMemo(() => orders.filter(o => o.status === 'Completed'), [orders]);

  const spendingData = useMemo(() => {
    const daily: Record<string, number> = {};
    completedOrders.forEach(o => {
      const day = new Date(o.createdAt).toLocaleDateString(undefined, { weekday: 'short' });
      daily[day] = (daily[day] || 0) + o.total;
    });
    return Object.entries(daily).map(([name, amount]) => ({ name, amount }));
  }, [completedOrders]);

  const categoryData = useMemo(() => {
    const cats: Record<string, number> = {};
    completedOrders.forEach(o => {
      o.items.forEach(item => {
        const cat = item.meal.category;
        cats[cat] = (cats[cat] || 0) + (item.meal.cost * item.quantity);
      });
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value }));
  }, [completedOrders]);

  const nutrients = useMemo(() => {
    let carb = 0, protein = 0, fats = 0;
    completedOrders.forEach(o => {
      o.items.forEach(item => {
        const c = parseInt(item.meal.nutrients?.carb || '0') || 0;
        const p = parseInt(item.meal.nutrients?.protein || '0') || 0;
        const f = 15; // default since we don't have fats in schema yet
        carb += c * item.quantity;
        protein += p * item.quantity;
        fats += f * item.quantity;
      });
    });
    return [
      { name: 'Carbs', value: carb, goal: 300, color: '#f59e0b' },
      { name: 'Protein', value: protein, goal: 100, color: '#10b981' },
      { name: 'Fats', value: fats, goal: 70, color: '#06b6d4' },
    ];
  }, [completedOrders]);

  const totalSpent = completedOrders.reduce((sum, o) => sum + o.total, 0);

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6 px-8 text-center">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center text-primary">
          <TrendingUp size={40} />
        </div>
        <div>
          <h2 className="text-2xl font-bold mb-2">No Insight Data Yet</h2>
          <p className="text-zinc-500 text-sm">Place and complete orders to see your nutritional trends and budget tracking.</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pb-32 px-4 pt-12">
      <div className="mb-8 px-2">
        <h2 className="text-3xl font-bold">Food Insights</h2>
        <p className="text-zinc-500 font-medium tracking-tight">Your nutritional journey in numbers.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="glass-card p-5 bg-zinc-900 text-white">
           <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Total Spent</p>
           <p className="text-xl font-bold italic tracking-tighter">₦{totalSpent.toLocaleString()}</p>
        </div>
        <div className="glass-card p-5 border-emerald-100 bg-emerald-50/30">
           <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Orders Count</p>
           <p className="text-xl font-bold italic tracking-tighter text-emerald-700">{completedOrders.length}</p>
        </div>
      </div>

      <div className="space-y-8">
        <section>
          <div className="flex items-center gap-2 mb-4 px-2">
            <PieChartIcon size={16} className="text-primary" />
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">Spending by Category</h3>
          </div>
          <div className="glass-card p-4 h-64 bg-white shadow-sm border-zinc-100">
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                 <Pie
                   data={categoryData}
                   cx="50%"
                   cy="50%"
                   innerRadius={60}
                   outerRadius={80}
                   paddingAngle={5}
                   dataKey="value"
                 >
                   {categoryData.map((entry, index) => (
                     <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                   ))}
                 </Pie>
                 <Tooltip />
               </PieChart>
             </ResponsiveContainer>
             <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2">
               {categoryData.map((cat, i) => (
                 <div key={cat.name} className="flex items-center gap-1.5">
                   <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                   <span className="text-[10px] font-bold text-zinc-400 uppercase">{cat.name}</span>
                 </div>
               ))}
             </div>
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4 px-2">
            <Target size={16} className="text-emerald-500" />
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">Nutrient Intake vs Goal</h3>
          </div>
          <div className="space-y-4">
             {nutrients.map(n => {
               const percentage = Math.min(100, (n.value / n.goal) * 100);
               return (
                 <div key={n.name} className="glass-card p-5 bg-white border-zinc-100 shadow-sm">
                   <div className="flex justify-between items-end mb-3">
                     <div>
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">{n.name}</p>
                        <p className="text-lg font-black italic">{n.value}g <span className="text-xs font-normal text-zinc-400 not-italic">/ {n.goal}g</span></p>
                     </div>
                     <span className="text-xs font-bold text-primary">{Math.round(percentage)}%</span>
                   </div>
                   <div className="h-2 bg-zinc-50 rounded-full overflow-hidden border border-zinc-100">
                      <motion.div 
                        initial={{ width: 0 }} 
                        animate={{ width: `${percentage}%` }} 
                        className="h-full" 
                        style={{ backgroundColor: n.color }} 
                      />
                   </div>
                 </div>
               );
             })}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4 px-2">
            <BarChart3 size={16} className="text-amber-500" />
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">Spending Trends (Daily)</h3>
          </div>
          <div className="glass-card p-6 h-64 bg-white shadow-sm border-zinc-100">
             <ResponsiveContainer width="100%" height="100%">
               <BarChart data={spendingData}>
                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                 <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                 <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                 <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                 <Bar dataKey="amount" fill="#7c3aed" radius={[4, 4, 0, 0]} />
               </BarChart>
             </ResponsiveContainer>
          </div>
        </section>
      </div>
      <Footer />
    </motion.div>
  );
};

const AuthGateModal = ({ isOpen, onClose, onAlert }: { isOpen: boolean, onClose: () => void, onAlert: (m: string) => void }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [formData, setFormData] = useState({ fullName: '', email: '', password: '', phone: '', address: '' });

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePhone = (phone: string) => /^\+234\d{10}$/.test(phone);

  const formatAuthError = (err: any) => {
    const msg = err.message || String(err);
    if (msg.includes("Email rate limit exceeded")) {
      return "Hourly rate limit reached! Supabase free tier only allows 3 emails per hour. Please wait an hour, or go to your Supabase Dashboard > Authentication > Providers > Email and turn off 'Confirm Email' for testing.";
    }
    if (msg.includes("Error sending confirmation email")) {
      return "Could not send verification email. This is often due to Supabase's rate limits (3/hr) or misconfigured SMTP. You can bypass this by disabling 'Confirm Email' in your Supabase Auth settings.";
    }
    return msg;
  };

  const handleResetPassword = async () => {
    if (!validateEmail(formData.email)) {
      onAlert("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      await dbService.resetPassword(formData.email);
      onAlert("Password reset link sent to your email!");
      setIsForgotPassword(false);
    } catch (err: any) {
      onAlert(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async () => {
    if (!isSupabaseConfigured) {
      onAlert("Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
      return;
    }
    
    if (!formData.email || !formData.password) {
      onAlert("Email and password are required.");
      return;
    }

    if (!validateEmail(formData.email)) {
      onAlert("Please enter a valid student email address.");
      return;
    }

    if (formData.password.length < 6) {
      onAlert("Password must be at least 6 characters long.");
      return;
    }

    if (isSignUp) {
      if (!formData.fullName) {
        onAlert("Full Name is required for registration.");
        return;
      }
      if (!validatePhone(formData.phone)) {
        onAlert("Please use Nigerian phone format: +234 followed by 10 digits (e.g., +2348031234567)");
        return;
      }
    }

    setLoading(true);

    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Connection timed out. Please check your internet or Supabase status.")), 15000)
    );

    try {
      if (isSignUp) {
        const signUpPromise = supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: formData.fullName,
              phone: formData.phone,
              address: formData.address
            }
          }
        });

        const { error }: any = await Promise.race([signUpPromise, timeoutPromise]);
        if (error) throw error;
        setIsVerifying(true);
      } else {
        const signInPromise = supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password
        });

        const { data, error }: any = await Promise.race([signInPromise, timeoutPromise]);
        if (error) throw error;
        if (!data.user) throw new Error("Could not log in. Check your credentials.");
        onClose();
      }
    } catch (err: any) {
      onAlert(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8 text-center flex flex-col items-center gap-4 relative">
        <AnimatePresence>
          {loading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-white/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-4 rounded-3xl"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="text-primary"
              >
                <Loader2 size={40} />
              </motion.div>
              <p className="text-xs font-black uppercase tracking-widest text-primary animate-pulse">Authenticating...</p>
            </motion.div>
          )}
        </AnimatePresence>

        {isVerifying ? (
          <div className="flex flex-col items-center gap-6 py-6">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500">
               <CheckCircle2 size={40} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Verification Sent</h2>
              <p className="text-zinc-500 text-sm max-w-[240px]">We've sent a link to <b>{formData.email}</b>. Please click it to activate your student account.</p>
            </div>
            <button 
              onClick={() => { setIsVerifying(false); setIsSignUp(false); }} 
              className="btn-primary w-full justify-center"
            >
              Back to Login
            </button>
          </div>
        ) : isForgotPassword ? (
          <div className="w-full flex flex-col gap-4 py-4">
            <div className="w-16 h-16 bg-zinc-50 rounded-2xl flex items-center justify-center text-zinc-400 mb-2">
              <LogIn size={32} />
            </div>
            <h2 className="text-2xl font-bold">Reset Password</h2>
            <p className="text-zinc-500 text-sm">Enter your student email and we'll send you a link to reset your password.</p>
            <input 
              type="email" 
              placeholder="student@university.edu" 
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm w-full" 
            />
            <button 
              disabled={loading}
              onClick={handleResetPassword} 
              className="btn-primary w-full justify-center py-4 shadow-primary/20 disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  >
                    <Loader2 size={18} />
                  </motion.div>
                  <span>Sending...</span>
                </div>
              ) : 'Send Reset Link'}
            </button>
            <button onClick={() => setIsForgotPassword(false)} className="text-xs font-bold text-zinc-400 hover:text-primary transition-colors">
              Back to Sign In
            </button>
          </div>
        ) : (
          <>
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-white shadow-lg mb-2">
              <LogIn size={32} />
            </div>
            <h2 className="text-2xl font-bold">{isSignUp ? 'Create Student Account' : 'Welcome Back'}</h2>
            <p className="text-zinc-500 text-sm">Please sign in to place your order and save your favorite bowls.</p>
            
            <div className="w-full flex flex-col gap-3 mt-4">
              {isSignUp && (
                <input 
                  type="text" 
                  placeholder="Full Name" 
                  value={formData.fullName}
                  onChange={e => setFormData({...formData, fullName: e.target.value})}
                  className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm" 
                />
              )}
              <input 
                type="email" 
                placeholder="student@university.edu" 
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
                className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm" 
              />
              <input 
                type="password" 
                placeholder="Password (min 6 characters)" 
                value={formData.password}
                onChange={e => setFormData({...formData, password: e.target.value})}
                className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm" 
              />
              {!isSignUp && (
                <button 
                  onClick={() => setIsForgotPassword(true)}
                  className="text-right text-[10px] font-bold text-zinc-400 hover:text-primary transition-colors -mt-1 mr-1"
                >
                  Forgot password?
                </button>
              )}
              {isSignUp && (
                <>
                  <input 
                    type="text" 
                    placeholder="Phone Number (+234...)" 
                    value={formData.phone}
                    onChange={e => {
                      let val = e.target.value;
                      if (!val.startsWith('+234') && val.length > 0) val = '+234' + val.replace(/^0/, '');
                      setFormData({...formData, phone: val});
                    }}
                    className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm" 
                  />
                  <input 
                    type="text" 
                    placeholder="Hostel Address" 
                    value={formData.address}
                    onChange={e => setFormData({...formData, address: e.target.value})}
                    className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm" 
                  />
                </>
              )}
              <button 
                disabled={loading}
                onClick={handleAuth} 
                className="btn-primary w-full justify-center py-4 shadow-primary/20 disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <Loader2 size={18} />
                    </motion.div>
                    <span>{isSignUp ? 'Creating Account...' : 'Signing In...'}</span>
                  </div>
                ) : (isSignUp ? 'Sign Up' : 'Sign In')}
              </button>
              <button onClick={() => setIsSignUp(!isSignUp)} className="text-xs font-bold text-zinc-400 hover:text-primary transition-colors">
                {isSignUp ? 'Already a student member? Login' : 'New student? Start your journey here'}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

const HomePage = ({ onStartPlanner, addToCart, onViewMeal, meals }: { onStartPlanner: () => void, addToCart: (m: Meal) => void, onViewMeal: (m: Meal) => void, meals: Meal[], key?: string }) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col gap-12 pb-32">
    <header className="pt-8 text-center flex flex-col items-center gap-4 px-4">
      <div className="w-20 h-20 bg-primary rounded-3xl flex items-center justify-center text-white shadow-2xl rotate-3">
        <Utensils size={40} />
      </div>
      <h1 className="text-5xl font-bold tracking-tight mt-4 italic">Blessing Bowl</h1>
      <p className="text-zinc-600 max-w-md text-lg">Stress-free student meals. Balanced for your wallet and your brain.</p>
      <button onClick={onStartPlanner} className="btn-primary mt-4">
        Build My Week <ChevronRight size={20} />
      </button>
    </header>

    <section className="grid grid-cols-1 md:grid-cols-3 gap-6 px-4">
      <FeatureCard icon={<Calculator className="text-orange-500" />} title="Wallet Guard" description="We ensure your whole week's meals stay within your student allowance." />
      <FeatureCard icon={<Clock className="text-emerald-500" />} title="Speed Prep" description="Recipes that respect your study time. Fast, simple, and effective." />
      <FeatureCard icon={<Heart className="text-rose-500" />} title="Brain Fuel" description="Macros balanced for focus and long library nights." />
    </section>

    <section className="px-4">
      <h2 className="text-2xl font-bold mb-6 flex justify-between items-center px-2">
        <span>Student Classics</span>
        <Star size={20} className="text-primary opacity-20" />
      </h2>
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
        {meals.slice(0, 8).map(meal => (
          <div key={meal.id} className="min-w-[280px] glass-card overflow-hidden group">
            <div className="relative h-40 overflow-hidden cursor-pointer" onClick={() => onViewMeal(meal)}>
              <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-[10px] font-bold shadow-sm">
                ₦{meal.cost.toLocaleString()}
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-bold text-lg hover:text-primary transition-colors cursor-pointer line-clamp-1" onClick={() => onViewMeal(meal)}>{meal.name}</h3>
              <div className="flex items-center justify-between mt-2 text-sm text-zinc-500">
                <div className="flex items-center gap-1">
                  <Star size={14} className="text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold">{meal.rating || 4.5}</span>
                </div>
                <span className="flex items-center gap-1 font-medium"><Clock size={16}/> {meal.time}m</span>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); addToCart(meal); }}
                className="mt-4 w-full flex items-center justify-center gap-2 bg-zinc-900 text-white py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-primary transition-all active:scale-95"
              >
                <Plus size={14} /> Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
    <Footer />
  </motion.div>
);

const FeatureCard = ({ icon, title, description }: { icon: any, title: string, description: string }) => (
  <div className="glass-card p-6 flex flex-col gap-3">
    <div className="w-12 h-12 rounded-xl bg-zinc-50 flex items-center justify-center border border-zinc-100">{icon}</div>
    <h3 className="font-bold text-xl">{title}</h3>
    <p className="text-zinc-500 leading-relaxed text-sm">{description}</p>
  </div>
);

const PlannerPage = ({ 
  savedPlans, 
  savePlan, 
  deletePlan, 
  updatePlan,
  onViewMeal,
  addPlanToCart,
  meals,
  isSavingPlan,
  setIsSavingPlan,
  onAlert
}: { 
  savedPlans: SavedPlan[], 
  savePlan: (p: DayPlan[], d: 'Weekly' | 'Monthly') => Promise<boolean>, 
  deletePlan: (id: string) => void,
  updatePlan: (id: string, p: DayPlan[]) => Promise<boolean>,
  onViewMeal: (m: Meal) => void,
  addPlanToCart: (p: DayPlan[]) => void,
  meals: Meal[],
  isSavingPlan: boolean,
  setIsSavingPlan: (v: boolean) => void,
  onAlert: (m: string) => void,
  key?: string
}) => {
  const [preferences, setPreferences] = useState<UserPreferences>({ budget: 20000, maxCookingTime: 30, duration: 'Weekly' });
  const [tempPlan, setTempPlan] = useState<DayPlan[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentWeek, setCurrentWeek] = useState(0);

  const toggleMeal = (dayIdx: number, type: 'breakfast' | 'lunch' | 'dinner') => {
    const mealPool = type === 'breakfast' ? meals.filter(m => m.category === 'Breakfast & Easy' || m.category === 'Pasta & Noodles') : meals.filter(m => m.category !== 'Breakfast & Easy');
    const currentIndex = mealPool.findIndex(m => m.id === tempPlan[dayIdx][type].id);
    const nextMeal = mealPool[(currentIndex + 1) % mealPool.length];
    
    setTempPlan(prev => prev.map((day, idx) => idx === dayIdx ? { ...day, [type]: nextMeal } : day));
  };

  const generatePlan = () => {
    const days = preferences.duration === 'Weekly' ? 7 : 28;
    const totalBudget = preferences.budget;
    const dailyTarget = totalBudget / (preferences.duration === 'Weekly' ? 7 : 30);
    
    const newPlan: DayPlan[] = [];
    const breakfasts = meals.filter(m => m.category === 'Breakfast & Easy' || m.category === 'Pasta & Noodles');
    const mains = meals.filter(m => m.category !== 'Breakfast & Easy');

    if (breakfasts.length === 0 || mains.length === 0) {
      onAlert("Menu is still loading or empty. Please wait a moment.");
      return;
    }

    for (let i = 0; i < days; i++) {
      const getMealWithinBudget = (pool: Meal[], target: number) => {
        const affordable = pool.filter(m => m.cost <= target && m.time <= preferences.maxCookingTime);
        const source = affordable.length > 0 ? affordable : pool.filter(m => m.cost <= target * 2.5);
        const finalPool = source.length > 0 ? source : pool.length > 0 ? [pool.sort((a,b) => a.cost - b.cost)[0]] : pool;
        
        if (!finalPool || finalPool.length === 0) return meals[0]; // Complete fallback
        return finalPool[Math.floor(Math.random() * finalPool.length)];
      };

      newPlan.push({
        breakfast: getMealWithinBudget(breakfasts, dailyTarget * 0.3),
        lunch: getMealWithinBudget(mains, dailyTarget * 0.35),
        dinner: getMealWithinBudget(mains, dailyTarget * 0.35)
      });
    }
    setTempPlan(newPlan);
  };

  const displayedPlan = preferences.duration === 'Weekly' ? tempPlan : tempPlan.slice(currentWeek * 7, (currentWeek + 1) * 7);
  const planTotal = tempPlan.reduce((acc, day) => acc + day.breakfast.cost + day.lunch.cost + day.dinner.cost, 0);

  const canSave = true; // Allow multiple plans

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="pb-32 px-4 pt-12">
      <div className="flex justify-between items-start mb-2 px-2">
        <div>
          <h2 className="text-3xl font-bold">The Planner</h2>
          <p className="text-zinc-500">{editingId ? 'Editing your layout.' : 'Student budgeting at its finest.'}</p>
        </div>
        {tempPlan.length > 0 && (
          <div className="flex flex-col items-end gap-2">
            <div className={`px-4 py-2 rounded-2xl flex flex-col items-end ${planTotal > preferences.budget ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-inherit">Est. Total</span>
              <span className="text-lg font-bold">₦{planTotal.toLocaleString()}</span>
            </div>
            {!editingId && (
              <button 
                onClick={() => addPlanToCart(tempPlan)}
                className="flex items-center gap-1.5 bg-zinc-900 text-white px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-widest shadow-lg shadow-zinc-950/20 active:scale-95 transition-all"
              >
                <ShoppingBag size={12} /> Buy All
              </button>
            )}
          </div>
        )}
      </div>

      {!isCreating && tempPlan.length === 0 && (
        <div className="flex flex-col gap-6 mt-8">
          {savedPlans.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 px-2">Your Saved Shelves</h3>
              {savedPlans.map(sp => (
                <div key={sp.id} className="glass-card p-5 flex justify-between items-center group hover:border-primary/30 transition-all">
                  <div onClick={() => { setTempPlan(sp.plan); setPreferences({...preferences, duration: sp.duration}); setIsCreating(true); setEditingId(sp.id); }} className="cursor-pointer flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-lg">{sp.name}</p>
                      <span className="text-zinc-900 font-bold text-sm">₦{sp.plan.reduce((acc, d) => acc + (d.breakfast?.cost || 0) + (d.lunch?.cost || 0) + (d.dinner?.cost || 0), 0).toLocaleString()}</span>
                    </div>
                    <p className="text-[10px] text-zinc-400 font-bold uppercase">{sp.duration} Plan • {new Date(sp.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => addPlanToCart(sp.plan)}
                      className="p-2 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                    >
                      <ShoppingBag size={18} />
                    </button>
                    <button onClick={() => { setTempPlan(sp.plan); setPreferences({...preferences, duration: sp.duration}); setIsCreating(true); setEditingId(sp.id); }} className="p-2 text-zinc-400 hover:text-primary transition-colors"><Edit2 size={18} /></button>
                    <button onClick={() => deletePlan(sp.id)} className="text-zinc-400 hover:text-rose-500 p-2 transition-colors"><Trash2 size={18} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <button 
            onClick={() => { setIsCreating(true); setEditingId(null); }}
            className="group glass-card p-12 border-dashed border-2 flex flex-col items-center justify-center gap-4 text-zinc-400 hover:border-primary hover:text-primary transition-all active:scale-98"
          >
            <div className="w-16 h-16 rounded-full bg-zinc-50 flex items-center justify-center group-hover:bg-primary/10 transition-colors">
              <Plus size={32} />
            </div>
            <span className="font-bold uppercase tracking-widest text-xs">Create a new plan</span>
          </button>
        </div>
      )}

      {isCreating && (
        <>
          <div className="glass-card p-6 mb-8 flex flex-col gap-6">
            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Plan Duration</span>
              <div className="flex gap-2 font-mono">
                {['Weekly', 'Monthly'].map((d: any) => (
                  <button key={d} disabled={!!editingId} onClick={() => { setPreferences({...preferences, duration: d}); setTempPlan([]); }} className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${preferences.duration === d ? 'bg-zinc-900 text-white shadow-xl translate-y-[-2px]' : 'bg-zinc-50 text-zinc-400 border border-zinc-100'} ${editingId ? 'opacity-50 cursor-not-allowed' : ''}`}>{d}</button>
                ))}
              </div>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">My Total Budget (₦)</span>
              <input type="range" min="5000" max="80000" step="1000" value={preferences.budget} onChange={e => setPreferences({...preferences, budget: Number(e.target.value)})} className="w-full accent-primary" />
              <div className="flex justify-between px-1 font-mono"><span className="text-[10px] font-bold text-zinc-400">₦5k</span><span className="text-sm font-bold text-primary">₦{preferences.budget.toLocaleString()}</span><span className="text-[10px] font-bold text-zinc-400">₦80k</span></div>
            </label>
            
            <div className="flex gap-3">
              <button 
                onClick={() => { setIsCreating(false); setTempPlan([]); setEditingId(null); }}
                className="px-6 py-4 rounded-xl font-bold text-[10px] uppercase tracking-widest text-zinc-400 border border-zinc-100"
              >
                Back
              </button>
              <button onClick={generatePlan} className="btn-primary flex-1 justify-center py-4 text-xs font-black uppercase tracking-widest">Re-generate Plan</button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {tempPlan.length > 0 ? (
              <motion.div key={preferences.duration + currentWeek} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-6">
                <div className="flex items-center justify-between px-2">
                  <h3 className="text-xl font-bold">
                    {preferences.duration === 'Monthly' ? `Week ${currentWeek + 1}` : 'Proposed Schedule'}
                  </h3>
                  <div className="flex gap-2">
                    {preferences.duration === 'Monthly' && (
                      <div className="flex gap-1 mr-2">
                        {[0, 1, 2, 3].map(w => (
                          <button key={w} onClick={() => setCurrentWeek(w)} className={`w-8 h-8 rounded-full font-bold text-[10px] transition-all ${currentWeek === w ? 'bg-primary text-white scale-110 shadow-md' : 'bg-white border border-zinc-100 text-zinc-400'}`}>{w+1}</button>
                        ))}
                      </div>
                    )}
                      <button 
                        disabled={isSavingPlan}
                        onClick={async () => {
                          setIsSavingPlan(true);
                          let success = false;
                          try {
                            if (editingId) {
                              success = await updatePlan(editingId, tempPlan);
                            } else {
                              success = await savePlan(tempPlan, preferences.duration);
                            }
                            
                            if (success) {
                              setIsCreating(false);
                              setTempPlan([]);
                              setEditingId(null);
                            }
                          } finally {
                            setIsSavingPlan(false);
                          }
                        }} 
                        className={`p-2.5 rounded-full shadow-lg transition-all bg-emerald-500 text-white hover:bg-emerald-600 scale-110 ${isSavingPlan ? 'opacity-50 cursor-wait' : ''}`}
                      >
                        {isSavingPlan ? (
                          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                            <Loader2 size={20} />
                          </motion.div>
                        ) : (
                          <Save size={20} />
                        )}
                      </button>
                  </div>
                </div>

                {displayedPlan.map((day, idx) => {
                  const actualIdx = idx + (preferences.duration === 'Monthly' ? currentWeek * 7 : 0);
                  return (
                    <div key={actualIdx} className="glass-card overflow-hidden">
                      <div className="bg-zinc-50 px-4 py-2 border-b border-zinc-100 flex justify-between items-center text-zinc-400">
                        <span className="font-bold text-[10px] uppercase tracking-widest">Day {actualIdx + 1}</span>
                        <Leaf size={14} className="text-emerald-400/30" />
                      </div>
                      <div className="p-4 flex flex-col gap-4">
                        <MealRow type="Breakfast" meal={day.breakfast} onClick={() => onViewMeal(day.breakfast)} onSwap={() => toggleMeal(actualIdx, 'breakfast')} />
                        <div className="h-px bg-zinc-100 w-full" />
                        <MealRow type="Lunch" meal={day.lunch} onClick={() => onViewMeal(day.lunch)} onSwap={() => toggleMeal(actualIdx, 'lunch')} />
                        <div className="h-px bg-zinc-100 w-full" />
                        <MealRow type="Dinner" meal={day.dinner} onClick={() => onViewMeal(day.dinner)} onSwap={() => toggleMeal(actualIdx, 'dinner')} />
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            ) : (
              <div className="py-20 text-center text-zinc-400 flex flex-col items-center gap-4">
                <Leaf size={48} className="opacity-10" />
                <p className="text-sm font-medium">Fine-tune your budget and duration.</p>
              </div>
            )}
          </AnimatePresence>
        </>
      )}
      <Footer />
    </motion.div>
  );
};

const MealRow = ({ type, meal, onClick, onSwap }: { type: string, meal: Meal, onClick: () => void, onSwap: () => void }) => (
  <div className="flex gap-4 items-center w-full group">
    <div className="w-16 text-[9px] uppercase font-bold text-zinc-400 group-hover:text-primary transition-colors">{type}</div>
    <div className="flex-1 cursor-pointer" onClick={onClick}>
      <h4 className="font-bold text-sm leading-tight group-hover:translate-x-1 transition-transform">{meal.name}</h4>
    </div>
    <div className="flex items-center gap-2">
      <button onClick={onSwap} className="p-1.5 text-zinc-300 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition-all" title="Swap local meal">
        <RefreshCw size={14} />
      </button>
      <button onClick={onClick} className="p-1.5 text-zinc-200 hover:text-primary transition-colors">
        <Info size={16} />
      </button>
    </div>
  </div>
);

const MenuPage = ({ addToCart, onViewMeal, meals }: { addToCart: (m: Meal) => void, onViewMeal: (m: Meal) => void, meals: Meal[], key?: string }) => {
  const [filter, setFilter] = useState<MealCategory | 'All'>('All');
  const [isVisible, setIsVisible] = useState(true);
  const { scrollY } = useScroll();
  const lastScrollY = useRef(0);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const isScrollingUp = latest < lastScrollY.current;
    if (latest < 50) setIsVisible(true);
    else if (Math.abs(latest - lastScrollY.current) > 10) {
      setIsVisible(isScrollingUp);
    }
    lastScrollY.current = latest;
  });

  const filteredMeals = filter === 'All' ? meals : meals.filter(m => m.category === filter);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pb-32 px-4 pt-12">
      <h2 className="text-3xl font-bold mb-2 px-2">The Menu</h2>
      <p className="text-zinc-500 mb-8 px-2 font-medium">Fuel for your next big lecture.</p>

      <motion.div 
        animate={{ y: isVisible ? 0 : -80, opacity: isVisible ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className="fixed top-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-xl border-b border-zinc-100 pt-16 pb-4 px-4 shadow-sm pointer-events-auto"
      >
        <div className="flex gap-2 overflow-x-auto scrollbar-hide max-w-lg mx-auto">
          {['All', 'Pasta & Noodles', 'Rice', 'Soups', 'Yam & Potato', 'Beans', 'Breakfast & Easy'].map((cat: any) => (
            <button key={cat} onClick={() => setFilter(cat)} className={`whitespace-nowrap px-5 py-2.5 rounded-full font-bold text-[10px] uppercase tracking-widest transition-all ${filter === cat ? 'bg-zinc-900 text-white shadow-lg' : 'bg-zinc-50 text-zinc-400 border border-zinc-100'}`}>
              {cat}
            </button>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 pt-24">
        {filteredMeals.map((meal, index) => (
          <motion.div 
            layout 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            key={meal.id} 
            className="glass-card overflow-hidden group flex h-36"
          >
            <div className="relative w-36 h-36 flex-shrink-0 overflow-hidden cursor-pointer" onClick={() => onViewMeal(meal)}>
              <img src={meal.image} alt={meal.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-md leading-tight line-clamp-2 cursor-pointer hover:text-primary transition-colors" onClick={() => onViewMeal(meal)}>{meal.name}</h3>
                  <span className="font-mono font-bold text-primary ml-2 text-sm">₦{meal.cost.toLocaleString()}</span>
                </div>
                <div className="flex gap-3 text-[10px] mt-2 font-bold text-zinc-400 uppercase tracking-tighter">
                  <span className="flex items-center gap-1"><Clock size={12}/>{meal.time}m</span>
                  <span className="flex items-center gap-1 text-emerald-500"><Leaf size={12}/>{meal.nutrients.protein} High Protein</span>
                </div>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); addToCart(meal); }} 
                className="flex items-center justify-center gap-2 bg-zinc-900 text-white py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-primary transition-all active:scale-95 shadow-md shadow-zinc-950/20"
              >
                <Plus size={14} /> Add to Cart
              </button>
            </div>
          </motion.div>
        ))}
      </div>
      <Footer />
    </motion.div>
  );
};

const CartPage = ({ cart, updateQuantity, removeFromCart, onCheckout, showPayment, onConfirmPayment }: { cart: CartItem[], updateQuantity: (id: string, delta: number) => void, removeFromCart: (id: string) => void, onCheckout: () => void, showPayment: boolean, onConfirmPayment: () => void, key?: string }) => {
  const total = cart.reduce((sum, item) => sum + (item.meal.cost * item.quantity), 0);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="pb-32 px-4 pt-12">
      <h2 className="text-3xl font-bold mb-2 px-2">Your Cart</h2>
      <p className="text-zinc-500 mb-8 px-2 font-medium">Getting closer to a great meal.</p>

      {cart.length > 0 ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            {cart.map(item => (
              <div key={item.meal.id} className="glass-card p-4 flex gap-4 items-center">
                <img src={item.meal.image} alt={item.meal.name} className="w-16 h-16 rounded-xl object-cover" />
                <div className="flex-1">
                  <h4 className="font-bold text-sm leading-tight mb-1">{item.meal.name}</h4>
                  <p className="text-primary font-bold text-sm">₦{item.meal.cost.toLocaleString()}</p>
                </div>
                {!showPayment && (
                  <div className="flex items-center gap-3 bg-zinc-50 rounded-xl px-2 py-1 border border-zinc-100">
                    <button onClick={() => updateQuantity(item.meal.id, -1)} className="p-1 hover:text-primary"><Minus size={14} /></button>
                    <span className="font-mono font-bold text-sm w-4 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.meal.id, 1)} className="p-1 hover:text-primary"><Plus size={14} /></button>
                  </div>
                )}
                {!showPayment && <button onClick={() => removeFromCart(item.meal.id)} className="p-2 text-zinc-300 hover:text-rose-500 transition-colors"><X size={18} /></button>}
              </div>
            ))}
          </div>

          <div className="glass-card p-6 flex flex-col gap-4">
             {showPayment ? (
               <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
                 <div className="bg-primary/5 border border-primary/10 rounded-2xl p-5 flex flex-col gap-4">
                    <div className="flex justify-between items-start">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Payment Details</p>
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-primary shadow-sm"><Calculator size={16} /></div>
                    </div>
                    <div className="space-y-4">
                       <div>
                         <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Bank Name</p>
                         <p className="font-bold text-sm">Student Bank PLC</p>
                       </div>
                       <div>
                         <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Account Number</p>
                         <p className="font-mono font-bold text-lg select-all">1234567890</p>
                       </div>
                       <div>
                         <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Account Name</p>
                         <p className="font-bold text-sm">Blessing Bowl Enterprise</p>
                       </div>
                    </div>
                    <div className="h-px bg-primary/10 w-full" />
                    <div className="flex justify-between items-center">
                       <p className="text-[10px] text-zinc-400 font-bold uppercase">Exact Amount</p>
                       <p className="text-xl font-bold italic text-primary">₦{(total + 300).toLocaleString()}</p>
                    </div>
                 </div>
                 <button onClick={onConfirmPayment} className="btn-primary w-full justify-center py-5 text-lg shadow-xl shadow-primary/20">I have sent the money</button>
               </motion.div>
             ) : (
               <>
                 <div className="flex justify-between items-center text-zinc-400 text-[10px] font-extrabold uppercase tracking-widest">
                   <span>Subtotal</span>
                   <span>₦{total.toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between items-center text-zinc-400 text-[10px] font-extrabold uppercase tracking-widest">
                   <span>Delivery/Svc</span>
                   <span>₦300</span>
                 </div>
                 <div className="h-px bg-zinc-100 w-full" />
                 <div className="flex justify-between items-end">
                   <span className="font-extrabold text-[10px] uppercase text-zinc-400 tracking-widest">Total</span>
                   <span className="font-bold text-3xl text-zinc-900 tracking-tighter italic">₦{(total + 300).toLocaleString()}</span>
                 </div>
                 <button onClick={onCheckout} className="btn-primary w-full justify-center py-5 text-lg shadow-xl shadow-primary/20">Complete Order</button>
               </>
             )}
          </div>
        </div>
      ) : (
        <div className="py-20 text-center flex flex-col items-center gap-4 text-zinc-400">
          <ShoppingBag size={64} className="opacity-10" />
          <p className="text-sm font-bold uppercase tracking-widest">Your cart is empty.</p>
        </div>
      )}
    </motion.div>
  );
};

const AccountPage = ({ settings, setSettings, favoriteMeals, isLoggedIn, userId, userEmail, onLoginClick, onLogout, orders, onAdminLoginAttempt, dbStatus, onAlert }: { settings: UserSettings, setSettings: (s: UserSettings) => void, favoriteMeals: Meal[], isLoggedIn: boolean, userId?: string, userEmail?: string, onLoginClick: () => void, onLogout: () => void, orders: Order[], onAdminLoginAttempt: () => void, dbStatus: 'connected' | 'disconnected' | 'error', onAlert: (m: string) => void, key?: string }) => {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pb-32 px-4 pt-12">
      <h2 className="text-3xl font-bold mb-2 px-2">Account</h2>
      <p className="text-zinc-500 mb-8 px-2 font-medium">Manage your student profile.</p>

      {isLoggedIn ? (
        <div className="glass-card p-6 mb-8 bg-zinc-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-white relative">
            <User size={24} />
            <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-zinc-900 ${
              dbStatus === 'connected' ? 'bg-emerald-500' : dbStatus === 'error' ? 'bg-rose-500' : 'bg-zinc-500'
            }`} />
          </div>
          <div className="flex-1">
            <div className="flex justify-between items-start">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-1">Active Student</p>
              <span className={`text-[8px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded ${
                dbStatus === 'connected' ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'
              }`}>
                DB: {dbStatus}
              </span>
            </div>
            <h3 className="font-bold text-lg tracking-tight leading-tight">{settings.fullName || 'Student Member'}</h3>
            <p className="text-[10px] font-medium text-zinc-500 tracking-tight">{userEmail}</p>
          </div>
        </div>
      ) : (
        <div className="glass-card p-8 mb-10 bg-primary/5 border-primary/20 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-primary shadow-sm">
            <User size={24} />
          </div>
          <div>
            <h3 className="font-bold text-lg leading-tight mb-1">Student Area</h3>
            <p className="text-xs text-zinc-500 max-w-[200px]">Log in to unlock saved plans, favoriting, and secure orders.</p>
          </div>
          <button onClick={onLoginClick} className="btn-primary w-full justify-center">
            Log In / Join Hub
          </button>
        </div>
      )}

      <div className="flex flex-col gap-10">
        <section className="flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 px-2 flex items-center gap-2">
            <User size={14} /> Profile Information
          </h3>
          <div className="glass-card p-6 flex flex-col gap-5 relative overflow-hidden">
            {!isLoggedIn && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center p-6 text-center">
                <div className="flex flex-col items-center gap-2">
                   <Lock size={20} className="text-zinc-400" />
                   <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Login to edit profile</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider ml-1 flex items-center gap-1.5"><User size={10}/> Full Name</label>
              <input 
                type="text" 
                value={settings.fullName || ''} 
                onChange={e => setSettings({...settings, fullName: e.target.value})} 
                placeholder="Your official name" 
                disabled={!isLoggedIn}
                className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm disabled:opacity-50" 
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider ml-1 flex items-center gap-1.5"><MapPin size={10}/> Delivery Address</label>
              <input 
                type="text" 
                value={settings.address} 
                onChange={e => setSettings({...settings, address: e.target.value})} 
                placeholder="Hostel address, Level, Room" 
                disabled={!isLoggedIn}
                className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm disabled:opacity-50" 
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider ml-1 flex items-center gap-1.5"><Phone size={10}/> Phone Number</label>
              <input 
                type="text" 
                value={settings.phone} 
                onChange={e => setSettings({...settings, phone: e.target.value})} 
                placeholder="+234..." 
                disabled={!isLoggedIn}
                className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-primary transition-all text-sm disabled:opacity-50" 
              />
            </div>
          </div>
          
          {isLoggedIn && (
            <button 
              onClick={async () => {
                try {
                  if (userId) {
                    await dbService.updateProfile(userId, settings);
                    onAlert("Settings saved successfully!");
                  }
                } catch (err: any) {
                  console.error("Save profile error:", err);
                  onAlert("Error saving settings: " + (err.message || "Unknown error"));
                }
              }}
              className="btn-primary w-full py-4 justify-center shadow-primary/20 mt-4"
            >
              Save Profile Settings
            </button>
          )}
        </section>

        {isLoggedIn && (
          <section className="flex flex-col gap-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 px-2 flex items-center gap-2">
              <Settings size={14} /> System Health
            </h3>
            <div className="glass-card p-6 flex flex-col gap-4">
               <div className="flex justify-between items-center">
                 <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Supabase Engine</span>
                 <span className={`text-[10px] font-bold uppercase ${dbStatus === 'connected' ? 'text-emerald-500' : 'text-rose-500'}`}>
                   {dbStatus === 'connected' ? 'ONLINE' : 'OFFLINE / ERROR'}
                 </span>
               </div>
               <button 
                 onClick={async () => {
                   const res = await dbService.testConnection();
                   onAlert(`DB Status: ${res.status.toUpperCase()}\nMessage: ${res.message}`);
                }}
                 className="text-[10px] font-bold text-primary hover:underline text-left"
               >
                 Run Connection Diagnostic
               </button>
            </div>
          </section>
        )}

        {isLoggedIn && (
          <section className="flex flex-col gap-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 px-2 flex items-center gap-2">
              <ShoppingBag size={14} /> Order History
            </h3>
            {orders.length > 0 ? (
              <div className="flex flex-col gap-3">
                {orders.map(order => (
                  <div key={order.id} className="glass-card p-4 flex flex-col gap-1">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">#{order.id.slice(0, 8)}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest ${order.status === 'Completed' ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'}`}>{order.status}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold">{order.items.length} Items</p>
                      <p className="text-sm font-bold text-primary">₦{order.total.toLocaleString()}</p>
                    </div>
                    <p className="text-[9px] text-zinc-400 font-bold uppercase">{new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card p-8 text-center text-zinc-400 text-[10px] font-bold uppercase tracking-widest leading-relaxed border-dashed border-2">
                No orders yet. Start your bowl journey!
              </div>
            )}
          </section>
        )}

        <section className="flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 px-2 flex items-center gap-2">
            <Palette size={14} /> Theme Preference
          </h3>
          <div className="flex gap-2 p-2 glass-card font-mono">
            {['light', 'dark', 'glass'].map(t => (
              <button key={t} onClick={() => setSettings({...settings, theme: t as any})} className={`flex-1 py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all ${settings.theme === t ? 'bg-primary text-white' : 'bg-zinc-50 text-zinc-400'}`}>{t}</button>
            ))}
          </div>
        </section>

        {isLoggedIn && (
          <button onClick={onLogout} className="btn-secondary w-full justify-center py-4 mb-8 text-xs font-bold uppercase tracking-widest text-rose-500 border-rose-100 bg-rose-50/30">
            Logout Account
          </button>
        )}

        <div className="flex justify-center pt-8 pb-4">
           <button 
             onClick={onAdminLoginAttempt}
             className="text-[11px] text-zinc-400 hover:text-primary transition-colors font-medium"
           >
             © 2026 Admin Dashboard
           </button>
        </div>
      </div>
    </motion.div>
  );
};

const AdminLoginModal = ({ isOpen, onClose, onAuth, onAlert }: { isOpen: boolean, onClose: () => void, onAuth: () => void, onAlert: (m: string) => void }) => {
  const [data, setData] = useState({ username: '', pass: '' });
  
  const handleLogin = () => {
    if (data.username === 'test123' && data.pass === 'test123') {
      onAuth();
      setData({ username: '', pass: '' });
    } else {
      onAlert('Invalid Administrator Credentials');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8 flex flex-col items-center gap-4">
        <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center text-white shadow-xl mb-2">
          <Lock size={32} />
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold italic tracking-tighter">System Access</h2>
          <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest mt-1">Authorized Personnel Only</p>
        </div>

        <div className="w-full flex flex-col gap-3 mt-4">
          <input 
            type="text" 
            placeholder="Username" 
            value={data.username}
            onChange={e => setData({...data, username: e.target.value})}
            className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-zinc-900 transition-all text-sm font-mono" 
          />
          <input 
            type="password" 
            placeholder="Password" 
            value={data.pass}
            onChange={e => setData({...data, pass: e.target.value})}
            className="bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 outline-none focus:border-zinc-900 transition-all text-sm font-mono" 
          />
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-zinc-900 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-zinc-200"
          >
            Authenticate
          </button>
        </div>
      </div>
    </Modal>
  );
};

const AdminPage = ({ orders, meals, setMeals, updateOrderStatus, onExit, showToast, onAlert, onConfirm }: { 
  orders: Order[], 
  meals: Meal[],
  setMeals: (m: Meal[]) => void,
  updateOrderStatus: (id: string, status: any) => void, 
  onExit: () => void, 
  showToast: (m: string) => void,
  onAlert: (m: string) => void,
  onConfirm: (m: string, c: () => void) => void,
  key?: string 
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'users' | 'meals'>('orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Partial<Meal> | null>(null);

  useEffect(() => {
    if (activeTab === 'users') {
      setLoadingUsers(true);
      dbService.getProfiles().then(setProfiles).catch(console.error).finally(() => setLoadingUsers(false));
    }
  }, [activeTab]);

  const filteredOrders = orders.filter(o => 
    o.id.toLowerCase().includes(orderSearch.toLowerCase()) || 
    (o.customerEmail && o.customerEmail.toLowerCase().includes(orderSearch.toLowerCase()))
  );

  const handleSaveMeal = async () => {
    if (!editingMeal?.name || !editingMeal?.cost) return;
    
    const fullMeal = {
      id: editingMeal.id || Math.random().toString(36).substr(2, 9),
      name: editingMeal.name,
      cost: Number(editingMeal.cost),
      category: editingMeal.category || 'Rice',
      image: editingMeal.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800',
      time: Number(editingMeal.time) || 20,
      nutrients: editingMeal.nutrients || { carb: '45g', protein: '25g', vitamin: 'High' },
      ingredients: Array.isArray(editingMeal.ingredients) ? editingMeal.ingredients : ['Fresh components'],
      rating: Number(editingMeal.rating) || 4.5,
      isPopular: editingMeal.isPopular ?? false,
      proteinLevel: editingMeal.proteinLevel || 'High',
      calories: Number(editingMeal.calories) || 400
    } as Meal;

    try {
      const savedMeal = await dbService.upsertMeal(fullMeal);
      const updatedMeals = meals.find(m => m.id === fullMeal.id) 
        ? meals.map(m => m.id === fullMeal.id ? savedMeal : m) 
        : [savedMeal, ...meals];
      setMeals(updatedMeals);
      setEditingMeal(null);
      onAlert("Meal saved successfully!");
    } catch (err) {
      console.error(err);
      onAlert("Error saving meal item to Supabase. Check column names and permissions.");
    }
  };

  const handleDeleteMeal = async (id: string) => {
    if (!id) {
      onAlert("Invalid Meal ID");
      return;
    }
    
    onConfirm("Permanently remove this meal from the menu?", async () => {
      try {
        console.log("[Admin] Attempting to delete meal:", id);
        await dbService.deleteMeal(id);
        
        // Update local state immediately
        const remainingMeals = meals.filter(m => String(m.id) !== String(id));
        setMeals(remainingMeals);
        
        // Clear editing state if applicable
        setEditingMeal(null);
        
        showToast("Meal item deleted successfully.");
      } catch (err: any) {
        console.error("[Admin] Delete meal failed:", err);
        // More descriptive error
        const errorMsg = err.message || "The database rejected the deletion. You might need higher permissions.";
        onAlert(`Deletion Error: ${errorMsg}`);
      }
    });
  };

  const stats = {
    totalRevenue: orders.reduce((sum, o) => sum + (o.status === 'Completed' ? o.total : 0), 0),
    pendingCount: orders.filter(o => o.status === 'Pending').length,
    completedCount: orders.filter(o => o.status === 'Completed').length,
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pb-32 px-4 pt-12 min-h-screen bg-zinc-50">
      <div className="flex justify-between items-center mb-8 px-2">
        <div>
          <h2 className="text-3xl font-bold">Admin Hub</h2>
          <p className="text-zinc-500 font-medium">System management & control.</p>
        </div>
        <button onClick={onExit} className="p-3 bg-white rounded-2xl shadow-sm text-zinc-400 hover:text-zinc-900 transition-colors">
          <X size={20} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="glass-card p-4 text-center bg-white shadow-sm">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Revenue</p>
          <p className="text-sm font-bold text-primary">₦{stats.totalRevenue.toLocaleString()}</p>
        </div>
        <div className="glass-card p-4 text-center bg-white shadow-sm">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Pending</p>
          <p className="text-sm font-bold text-amber-500">{stats.pendingCount}</p>
        </div>
        <div className="glass-card p-4 text-center bg-white shadow-sm">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Served</p>
          <p className="text-sm font-bold text-emerald-500">{stats.completedCount}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-8 bg-zinc-200/50 p-1 rounded-2xl">
        {(['orders', 'users', 'meals'] as const).map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-3 px-4 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input 
              type="text" 
              placeholder="Search ID or Email..." 
              value={orderSearch}
              onChange={e => setOrderSearch(e.target.value)}
              className="w-full bg-white border border-zinc-100 rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-primary transition-all text-sm shadow-sm"
            />
          </div>
          
          <div className="flex flex-col gap-4">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-20 text-zinc-400">No orders matching search.</div>
            ) : (
              filteredOrders.map(order => (
                <div key={order.id} className="glass-card p-5 bg-white border-zinc-100 shadow-sm flex flex-col gap-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-mono text-xs font-bold text-primary mb-1">{order.id}</p>
                      <p className="text-xs font-medium text-zinc-500">{order.customerEmail}</p>
                    </div>
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                      order.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' : 
                      order.status === 'Declined' || order.status === 'Cancelled' ? 'bg-rose-50 text-rose-600' : 
                      'bg-amber-50 text-amber-600'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    {order.items.map((item, idx) => (
                      <p key={idx} className="text-[10px] font-bold text-zinc-600 font-mono">
                        {item.quantity}x {item.meal.name}
                      </p>
                    ))}
                  </div>

                  <div className="h-px bg-zinc-50 w-full" />
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-bold">₦{order.total.toLocaleString()}</p>
                    <div className="flex gap-2">
                       {order.status === 'Pending' && (
                         <>
                           <button 
                             onClick={() => updateOrderStatus(order.id, 'Declined')}
                             className="text-[10px] font-bold text-rose-500 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition-colors border border-rose-100"
                           >
                             Decline
                           </button>
                           <button 
                             onClick={() => updateOrderStatus(order.id, 'Completed')}
                             className="text-[10px] font-bold text-emerald-500 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors border border-emerald-100"
                           >
                             Complete
                           </button>
                         </>
                       )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center px-2">
             <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Registered Students</h3>
             <button 
               onClick={() => {
                 setLoadingUsers(true);
                 dbService.getProfiles().then(setProfiles).catch(console.error).finally(() => setLoadingUsers(false));
               }}
               className="text-[10px] font-bold text-primary hover:underline"
             >
               Refresh List
             </button>
          </div>
          {loadingUsers ? (
             <div className="text-center py-20 text-zinc-400 animate-pulse font-bold">Syncing Student Data...</div>
          ) : profiles.length === 0 ? (
             <div className="text-center py-20 text-zinc-400 italic">No registered students found.</div>
          ) : profiles.map(profile => (
            <div key={profile.id} className="glass-card p-5 bg-white flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center text-zinc-300">
                  <User size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-sm tracking-tight">{profile.full_name || 'Anonymous Student'}</h4>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-tighter">{profile.phone || 'No Phone Registered'}</p>
                </div>
              </div>
              <button 
                onClick={async () => {
                   onConfirm("Permanently delete this user profile?", async () => {
                     try {
                        await dbService.deleteProfile(profile.id);
                        setProfiles(profiles.filter(p => p.id !== profile.id));
                     } catch (err) {
                        onAlert("Error deleting user.");
                     }
                   });
                }}
                className="p-2 text-zinc-300 hover:text-rose-500 transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'meals' && (
        <div className="space-y-6">
          <button 
            onClick={() => setEditingMeal({})}
            className="btn-primary w-full justify-center gap-2 py-4"
          >
            <Plus size={18} /> Add New Meal Item
          </button>

          <div className="grid grid-cols-1 gap-4">
            {meals.map(meal => (
              <div key={meal.id} className="glass-card p-4 bg-white flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl overflow-hidden shadow-sm">
                    <img src={meal.image} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm tracking-tight">{meal.name}</h4>
                    <p className="text-[10px] text-zinc-400 font-extrabold italic">₦{meal.cost.toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditingMeal(meal)} className="p-2.5 text-zinc-400 hover:bg-zinc-50 rounded-xl transition-colors border border-transparent hover:border-zinc-100"><Settings size={16} /></button>
                  <button onClick={() => handleDeleteMeal(meal.id)} className="p-2.5 text-rose-400 hover:bg-rose-50 rounded-xl transition-colors border border-transparent hover:border-rose-100"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Editing Meal Modal */}
      <Modal isOpen={!!editingMeal} onClose={() => setEditingMeal(null)}>
         {editingMeal && (
           <div className="p-8 space-y-8">
             <div className="space-y-2">
               <h3 className="text-3xl font-black italic tracking-tighter">{editingMeal.id ? 'EDIT MEAL' : 'ADD MEAL'}</h3>
               <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Update your student menu catalog.</p>
             </div>
             <div className="flex flex-col gap-5">
               <div className="space-y-2">
                 <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Meal Name</label>
                 <input type="text" value={editingMeal.name || ''} onChange={e => setEditingMeal({...editingMeal, name: e.target.value})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold" placeholder="e.g., Spicy Turkey Bowl" />
               </div>
               <div className="space-y-2">
                 <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Price (₦)</label>
                 <input type="number" value={editingMeal.cost || ''} onChange={e => setEditingMeal({...editingMeal, cost: e.target.value})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold" placeholder="2500" />
               </div>
               <div className="space-y-2">
                 <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Image URL</label>
                 <input type="text" value={editingMeal.image || ''} onChange={e => setEditingMeal({...editingMeal, image: e.target.value})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold" placeholder="https://..." />
               </div>
               <div className="flex gap-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Rating</label>
                    <input type="number" step="0.1" max="5" min="1" value={editingMeal.rating || ''} onChange={e => setEditingMeal({...editingMeal, rating: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Time (mins)</label>
                    <input type="number" value={editingMeal.time || ''} onChange={e => setEditingMeal({...editingMeal, time: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold" />
                  </div>
               </div>
               <div className="flex gap-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Protein Level</label>
                    <select value={editingMeal.proteinLevel || 'High'} onChange={e => setEditingMeal({...editingMeal, proteinLevel: e.target.value})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold">
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Calories</label>
                    <input type="number" value={editingMeal.calories || ''} onChange={e => setEditingMeal({...editingMeal, calories: Number(e.target.value)})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold" />
                  </div>
               </div>
               <div className="space-y-2">
                 <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Category</label>
                 <select value={editingMeal.category || 'Rice'} onChange={e => setEditingMeal({...editingMeal, category: e.target.value as any})} className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-4 outline-none focus:border-primary text-sm font-bold">
                   <option value="Pasta & Noodles">Pasta & Noodles</option>
                   <option value="Rice">Rice</option>
                   <option value="Soups">Soups</option>
                   <option value="Yam & Potato">Yam & Potato</option>
                   <option value="Beans">Beans</option>
                   <option value="Breakfast & Easy">Breakfast & Easy</option>
                 </select>
               </div>
             </div>
             <div className="flex gap-3">
                {editingMeal.id && (
                  <button 
                    onClick={() => handleDeleteMeal(editingMeal.id as string)} 
                    className="flex-1 px-6 py-4 rounded-xl font-bold text-[10px] uppercase tracking-widest text-rose-500 border border-rose-100 hover:bg-rose-50 transition-colors"
                  >
                    Delete Meal
                  </button>
                )}
                <button onClick={handleSaveMeal} className="btn-primary flex-1 justify-center py-5 text-sm font-black uppercase tracking-widest shadow-2xl shadow-primary/20">Save Meal Item</button>
              </div>
           </div>
         )}
      </Modal>
    </motion.div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>(() => {
    try {
      const local = localStorage.getItem('saved_plans');
      return local ? JSON.parse(local) : [];
    } catch { return []; }
  });
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [meals, setMeals] = useState<Meal[]>(MOCK_MEALS);
  const [settings, setSettings] = useState<UserSettings>({
    fullName: '',
    address: '',
    phone: '',
    theme: 'glass',
    favorites: [],
    isAdmin: false
  });
  const isSyncingProfile = useRef(false);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [orders, setOrders] = useState<Order[]>([]);
  const [dbStatus, setDbStatus] = useState<'connected' | 'disconnected' | 'error'>('disconnected');
  const [showPaymentFlow, setShowPaymentFlow] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string} | null>(null);
  const [confirmConfig, setConfirmConfig] = useState<{isOpen: boolean, title: string, message: string, onConfirm: () => void} | null>(null);

  const customAlert = (message: string, title: string = "Notice") => {
    setAlertConfig({ isOpen: true, title, message });
  };

  const customConfirm = (message: string, onConfirm: () => void, title: string = "Are you sure?") => {
    setConfirmConfig({ isOpen: true, title, message, onConfirm });
  };

  // --- Supabase Data Sync ---

  // Sync saved plans to local storage
  useEffect(() => {
    localStorage.setItem('saved_plans', JSON.stringify(savedPlans));
  }, [savedPlans]);

  useEffect(() => {
    const initData = async () => {
      if (!isSupabaseConfigured) {
        setDbStatus('disconnected');
        return;
      }
      try {
        const fetchedMeals = await dbService.getMeals();
        setDbStatus('connected');
        setMeals(fetchedMeals);
        
        const fetchedPlans = await dbService.getPlans();
        setSavedPlans(fetchedPlans);
        
        // Fetch orders if logged in (RLS will filter to own orders if not admin)
        if (isLoggedIn || settings.isAdmin) {
          const fetchedOrders = await dbService.getOrders();
          setOrders(fetchedOrders);
        }
      } catch (err) {
        console.error("Error initializing data:", err);
        setDbStatus('error');
        showToast("Database sync failed. Check schema.");
      }
    };
    initData();
  }, [settings.isAdmin, isLoggedIn, currentUser?.id]);

  // Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setCurrentUser(session.user);
        setIsLoggedIn(true);
        loadProfile(session.user.id, session.user.user_metadata);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setCurrentUser(session.user);
        setIsLoggedIn(true);
        loadProfile(session.user.id, session.user.user_metadata);
      } else {
        setCurrentUser(null);
        setIsLoggedIn(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadProfile = async (userId: string, userMeta?: any) => {
    try {
      isSyncingProfile.current = true;
      let profile = await dbService.getProfile(userId);
      if (!profile && userMeta) {
        // Create initial profile from metadata
        const initialSettings: UserSettings = {
          fullName: userMeta.full_name || '',
          address: userMeta.address || '',
          phone: userMeta.phone || '',
          theme: 'glass',
          favorites: [],
          isAdmin: false
        };
        await dbService.updateProfile(userId, initialSettings);
        profile = initialSettings;
      }
      if (profile) setSettings(profile);
    } catch (err) {
      console.error("Error loading profile:", err);
    } finally {
      setTimeout(() => { isSyncingProfile.current = false; }, 100);
    }
  };

  // Remove auto-save to allow manual saves only, preventing sync issues
  /*
  useEffect(() => {
    if (isLoggedIn && currentUser && !isSyncingProfile.current) {
      dbService.updateProfile(currentUser.id, settings);
    }
  }, [settings, isLoggedIn, currentUser]);
  */

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const addToCart = (meal: Meal) => {
    setCart(prev => {
      const existing = prev.find(item => item.meal.id === meal.id);
      if (existing) {
        return prev.map(item => item.meal.id === meal.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { meal, quantity: 1 }];
    });
    showToast(`Added ${meal.name} to cart!`);
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.meal.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.meal.id !== id));
  };

  const savePlan = async (plan: DayPlan[], duration: 'Weekly' | 'Monthly') => {
    const name = `${duration} Shelf ${savedPlans.length + 1}`;
    const tempSavedPlan: SavedPlan = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      duration,
      plan,
      createdAt: Date.now()
    };

    try {
      if (isLoggedIn && isSupabaseConfigured) {
        const dbPlan = await dbService.savePlan(tempSavedPlan, currentUser?.id);
        if (dbPlan) {
          setSavedPlans(prev => [dbPlan, ...prev]);
          showToast(`"${name}" saved to cloud!`);
          return true;
        }
      }
      
      // Fallback for non-supabase, public users, or limited connectivity
      setSavedPlans(prev => [tempSavedPlan, ...prev]);
      showToast(`"${name}" saved to this device!`);
      if (!isLoggedIn) {
        showToast("Login later to sync to cloud.");
      }
      return true;
    } catch (err) {
      console.error(err);
      setSavedPlans(prev => [tempSavedPlan, ...prev]);
      showToast("Saved locally (Sync pending)");
      return true;
    }
  };

  const updatePlan = async (id: string, plan: DayPlan[]) => {
    try {
      if (isSupabaseConfigured) {
        await dbService.updatePlan(id, plan);
        showToast("Plan synced to cloud!");
      } else {
        showToast("Plan updated locally!");
      }
      setSavedPlans(prev => prev.map(p => p.id === id ? { ...p, plan } : p));
      return true;
    } catch (err) {
      console.error(err);
      setSavedPlans(prev => prev.map(p => p.id === id ? { ...p, plan } : p));
      showToast("Updated locally (Cloud error)");
      return true;
    }
  };

  const addPlanToCart = (plan: DayPlan[]) => {
    const allMeals: Meal[] = [];
    plan.forEach(day => {
      allMeals.push(day.breakfast);
      allMeals.push(day.lunch);
      allMeals.push(day.dinner);
    });

    setCart(prev => {
      let newCart = [...prev];
      allMeals.forEach(meal => {
        const existing = newCart.find(item => item.meal.id === meal.id);
        if (existing) {
          newCart = newCart.map(item => item.meal.id === meal.id ? { ...item, quantity: item.quantity + 1 } : item);
        } else {
          newCart.push({ meal, quantity: 1 });
        }
      });
      return newCart;
    });
    setActiveTab('cart');
    showToast("Whole plan added to cart!");
  };

  const deletePlan = async (id: string) => {
    try {
      if (isLoggedIn && isSupabaseConfigured) {
        await dbService.deletePlan(id);
      }
      setSavedPlans(prev => prev.filter(sp => sp.id !== id));
      showToast("Shelf removed.");
    } catch (err) {
      setSavedPlans(prev => prev.filter(sp => sp.id !== id));
      showToast("Removed from device.");
    }
  };

  const toggleFavorite = (id: string) => {
    setSettings(prev => {
      const favorites = prev.favorites.includes(id) 
        ? prev.favorites.filter(fid => fid !== id) 
        : [...prev.favorites, id];
      return { ...prev, favorites };
    });
    showToast(settings.favorites.includes(id) ? "Removed from favorites" : "Added to favorites");
  };

  const handleRating = (mealId: string, rating: number) => {
    setRatings(prev => ({ ...prev, [mealId]: rating }));
    showToast(`Rated ${rating} stars!`);
  };

  const handleCheckout = () => {
    if (!isLoggedIn) {
      setShowAuthModal(true);
    } else {
      setShowPaymentFlow(true);
    }
  };

  const updateOrderStatus = async (id: string, status: 'Pending' | 'Completed' | 'Declined' | 'Cancelled') => {
    try {
      await dbService.updateOrderStatus(id, status);
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
      showToast(`Order marked as ${status}!`);
    } catch (err) {
      showToast("Error updating status.");
    }
  };

  const confirmPayment = async () => {
    const total = cart.reduce((sum, item) => sum + (item.meal.cost * item.quantity), 0) + 300;
    const newOrder: Order = {
      id: 'ORD' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      items: [...cart],
      total,
      status: 'Pending',
      createdAt: Date.now(),
      customerEmail: currentUser?.email || 'guest@university.edu',
      customerPhone: settings.phone,
      customerAddress: settings.address
    };
    try {
      const saved = await dbService.saveOrder(newOrder, currentUser?.id);
      setOrders([saved, ...orders]);
      setCart([]);
      setShowPaymentFlow(false);
      showToast("Order placed via Supabase!");
      setActiveTab('settings');
    } catch (err) {
      showToast("Error saving order.");
    }
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const favoriteMeals = meals.filter(m => settings.favorites.includes(m.id));

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setIsLoggedIn(false);
    setCurrentUser(null);
    setSettings({ address: '', phone: '', theme: 'glass', favorites: [], isAdmin: false });
    showToast("Logged out successfully");
  };

  return (
    <div className={`min-h-screen max-w-lg mx-auto bg-background relative overflow-x-hidden selection:bg-primary/30 ${settings.theme === 'dark' ? 'dark bg-zinc-950 text-white' : ''}`}>
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }} 
            animate={{ y: 20, opacity: 1 }} 
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-4 left-4 right-4 z-[200] max-w-xs mx-auto bg-zinc-900 border border-white/10 text-white px-5 py-4 rounded-3xl flex items-center gap-3 shadow-2xl"
          >
            <CheckCircle2 className="text-primary" size={20} />
            <span className="text-xs font-extrabold uppercase tracking-widest">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {activeTab === 'home' && <HomePage key="home" onStartPlanner={() => setActiveTab('planner')} addToCart={addToCart} onViewMeal={setSelectedMeal} meals={meals} />}
        {activeTab === 'dashboard' && <DashboardPage key="dashboard" orders={orders} />}
        {activeTab === 'planner' && <PlannerPage key="planner" savedPlans={savedPlans} savePlan={savePlan} deletePlan={deletePlan} updatePlan={updatePlan} addPlanToCart={addPlanToCart} onViewMeal={setSelectedMeal} meals={meals} isSavingPlan={isSavingPlan} setIsSavingPlan={setIsSavingPlan} onAlert={customAlert} />}
        {activeTab === 'menu' && <MenuPage key="menu" addToCart={addToCart} onViewMeal={setSelectedMeal} meals={meals} />}
        {activeTab === 'cart' && <CartPage key="cart" cart={cart} updateQuantity={updateQuantity} removeFromCart={removeFromCart} onCheckout={handleCheckout} showPayment={showPaymentFlow} onConfirmPayment={confirmPayment} />}
        {activeTab === 'settings' && <AccountPage key="settings" settings={settings} setSettings={setSettings} favoriteMeals={favoriteMeals} isLoggedIn={isLoggedIn} userId={currentUser?.id} userEmail={currentUser?.email} onLoginClick={() => setShowAuthModal(true)} onLogout={handleLogout} orders={orders} onAdminLoginAttempt={() => setShowAdminLogin(true)} dbStatus={dbStatus} onAlert={customAlert} />}
        {activeTab === 'admin' && <AdminPage key="admin" orders={orders} meals={meals} setMeals={setMeals} updateOrderStatus={updateOrderStatus} onExit={() => { setActiveTab('settings'); }} showToast={showToast} onAlert={customAlert} onConfirm={customConfirm} />}
      </AnimatePresence>
      
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} cartCount={cartCount} showAdmin={settings.isAdmin} />

      <AuthGateModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} onAlert={customAlert} />

      <AdminLoginModal isOpen={showAdminLogin} onClose={() => setShowAdminLogin(false)} onAlert={customAlert} onAuth={async () => {
        const newSettings = {...settings, isAdmin: true};
        setSettings(newSettings);
        setShowAdminLogin(false);
        setActiveTab('admin');
        showToast("Admin sessions initialized.");
        
        // Sync with database if logged in
        if (currentUser?.id) {
          try {
            await dbService.updateProfile(currentUser.id, newSettings);
            showToast("Database permissions granted.");
          } catch (e) {
            console.error("Policy sync failed:", e);
          }
        }
      }} />

      <Modal isOpen={!!selectedMeal} onClose={() => setSelectedMeal(null)}>
        {selectedMeal && (
          <div className="flex flex-col">
            <div className="h-72 relative">
              <img src={selectedMeal.image} alt={selectedMeal.name} className="w-full h-full object-cover" />
              <button 
                onClick={() => setSelectedMeal(null)}
                className="absolute top-4 right-4 bg-black/50 text-white p-2.5 rounded-full backdrop-blur-md"
              >
                <X size={20} />
              </button>
              <button 
                onClick={() => toggleFavorite(selectedMeal.id)}
                className={`absolute top-4 left-4 p-2.5 rounded-full backdrop-blur-md transition-colors ${settings.favorites.includes(selectedMeal.id) ? 'bg-rose-500 text-white' : 'bg-black/50 text-white'}`}
              >
                <Heart size={20} fill={settings.favorites.includes(selectedMeal.id) ? 'currentColor' : 'none'} />
              </button>
            </div>
            <div className="p-8 flex flex-col gap-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold mb-2 leading-tight">{selectedMeal.name}</h3>
                  <div className="flex gap-4">
                    <span className="flex items-center gap-1.5 text-zinc-500 font-bold text-xs"><Clock size={16} /> {selectedMeal.time} mins</span>
                    <span className="flex items-center gap-1.5 text-primary font-bold text-xs">₦{selectedMeal.cost.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-b border-zinc-100 py-4">
                <div className="flex-1">
                   <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Rate this meal</p>
                   <div className="flex gap-1.5">
                     {[1, 2, 3, 4, 5].map(star => (
                       <button key={star} onClick={() => handleRating(selectedMeal.id, star)}>
                         <Star size={24} className={ratings[selectedMeal.id] >= star ? 'text-amber-400 fill-amber-400' : 'text-zinc-200'} />
                       </button>
                     ))}
                   </div>
                </div>
              </div>

              <div>
                <h4 className="font-extrabold text-[10px] uppercase tracking-widest text-zinc-400 mb-4 flex items-center gap-2">
                  <Leaf size={14} className="text-primary" /> Ingredients
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {selectedMeal.ingredients.map((ing, i) => (
                    <div key={i} className="flex items-center gap-2 text-zinc-600 bg-zinc-50 px-4 py-2.5 rounded-xl text-xs font-bold border border-zinc-100">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {ing}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <NutrientBadge label="Carbs" value={selectedMeal.nutrients.carb} color="orange" />
                <NutrientBadge label="Protein" value={selectedMeal.nutrients.protein} color="emerald" />
                <NutrientBadge label="Vitamins" value={selectedMeal.nutrients.vitamin} color="blue" />
              </div>

              <button 
                onClick={() => {
                  addToCart(selectedMeal);
                  setSelectedMeal(null);
                }}
                className="btn-primary w-full justify-center py-5 shadow-xl shadow-primary/20"
              >
                <Plus size={20} /> Add to Cart
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal 
        isOpen={!!confirmConfig} 
        title={confirmConfig?.title || ""} 
        message={confirmConfig?.message || ""} 
        onConfirm={() => { confirmConfig?.onConfirm(); setConfirmConfig(null); }} 
        onCancel={() => setConfirmConfig(null)} 
      />

      <AlertModal 
        isOpen={!!alertConfig} 
        title={alertConfig?.title || ""} 
        message={alertConfig?.message || ""} 
        onClose={() => setAlertConfig(null)} 
      />
    </div>
  );
}

const NutrientBadge = ({ label, value, color }: { label: string, value: string, color: string }) => {
  const colors: Record<string, string> = {
    orange: 'bg-orange-50 text-orange-600 border-orange-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-100'
  };
  
  return (
    <div className={`p-3 rounded-2xl border text-center ${colors[color]}`}>
      <p className="text-[9px] uppercase font-bold opacity-60 mb-1">{label}</p>
      <p className="text-xs font-extrabold tracking-tighter">{value}</p>
    </div>
  );
}
