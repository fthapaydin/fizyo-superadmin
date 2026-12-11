import { useState } from 'react';
import axios from 'axios';
import { API_URL } from '../lib/api';
import { setAdminToken } from '../lib/supabase';
import { ShieldCheck, Lock, Mail, Loader2, ArrowRight, LayoutDashboard, Building2, Users, Eye, EyeOff } from 'lucide-react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Giriş backend'de .env'deki SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD ile doğrulanır
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/superadmin/login`, { email: email.trim(), password });
      setAdminToken(res.data.token, res.data.expires_at);
      const superAdminUser = {
        name: res.data.superadmin?.full_name || 'Süper Yönetici',
        email: res.data.superadmin?.email,
        role: 'superadmin',
      };
      localStorage.setItem('fizyo_superadmin', JSON.stringify(superAdminUser));
      onLogin(superAdminUser);
    } catch (err) {
      setError(err.response?.data?.error || 'Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafb] flex">
      <div className="hidden lg:flex flex-col justify-between w-[55%] bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950 p-12 relative overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/20 rounded-full blur-[120px]"></div>
        
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <ShieldCheck size={22} className="text-white" />
          </div>
          <div>
            <span className="text-xl font-bold text-white tracking-tight block">Fizyotim</span>
            <span className="text-xs text-emerald-400 font-semibold tracking-wider uppercase block">Süper Admin</span>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-xl">
          <h1 className="text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.15] mb-6">
            Tüm klinikleri tek merkezden <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">kolayca yönetin.</span>
          </h1>
          <p className="text-lg text-slate-300 leading-relaxed font-medium mb-10">
            Fizyotim Master Yönetim Paneli ile platformdaki tüm klinikleri, kullanıcıları ve randevu sistemlerini güvenle kontrol edin.
          </p>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12 bg-white relative">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex items-center gap-3 mb-10 justify-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <ShieldCheck size={26} className="text-white" />
            </div>
            <div>
              <span className="text-2xl font-bold text-slate-900 tracking-tight block">Fizyotim</span>
              <span className="text-xs text-emerald-600 font-semibold tracking-wider uppercase block">Süper Admin</span>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Hoş Geldiniz</h2>
            <p className="text-sm text-slate-500 font-medium">Master panele erişmek için giriş yapın.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-2">
                Yönetici E-Posta
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-white border border-slate-200 text-slate-900 text-[14px] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all placeholder:text-slate-400 font-medium shadow-2xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-slate-700 mb-2">
                Master Şifre
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-11 pr-11 rounded-xl bg-white border border-slate-200 text-slate-900 text-[14px] focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all placeholder:text-slate-400 font-medium shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                  title={showPassword ? "Şifreyi Gizle" : "Şifreyi Göster"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-[13px] font-medium text-red-600 flex items-start gap-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-[14px] font-semibold transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:active:scale-100"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Giriş Yapılıyor...</span>
                </>
              ) : (
                <>
                  <span>Yönetim Paneline Gir</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-[12px] text-slate-500 font-medium">
              Giriş: <span className="text-slate-700 font-mono bg-slate-100 px-1.5 py-0.5 rounded">admin@fizyotim.com</span> / <span className="text-slate-700 font-mono bg-slate-100 px-1.5 py-0.5 rounded">admin123</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
