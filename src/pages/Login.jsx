import { useState } from 'react';
import axios from 'axios';
import { API_URL } from '../lib/api';
import { setAdminToken } from '../lib/supabase';
import { ShieldCheck, Lock, Mail, Loader2, Eye, EyeOff } from 'lucide-react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState(null); // null: sunucu doğrulama kodu istemedi

  // Giriş backend'de .env'deki SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD ile doğrulanır
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/superadmin/login`, { email: email.trim(), password, code: code || undefined });
      setAdminToken(res.data.token, res.data.expires_at);
      const superAdminUser = {
        name: res.data.superadmin?.full_name || 'Süper Yönetici',
        email: res.data.superadmin?.email,
        role: 'superadmin',
      };
      localStorage.setItem('fizyo_superadmin', JSON.stringify(superAdminUser));
      onLogin(superAdminUser);
    } catch (err) {
      const firstAsk = err.response?.data?.code === 'totp_required' && code === null;
      if (firstAsk) setCode('');
      setError(firstAsk ? '' : err.response?.data?.error || 'Sunucuya ulaşılamadı. Lütfen tekrar deneyin.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-8">
          <span className="w-9 h-9 rounded-lg bg-emerald-700 text-white flex items-center justify-center">
            <ShieldCheck size={18} />
          </span>
          <div>
            <p className="text-[15px] font-semibold text-gray-900 leading-tight">Fizyotim</p>
            <p className="text-[12px] text-gray-500">Platform yönetimi</p>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h1 className="text-[18px] font-semibold text-gray-900">Giriş yap</h1>
          <p className="text-[13px] text-gray-500 mt-1 mb-6">Bu panel yalnızca platform yöneticileri içindir.</p>

          {error && (
            <div className="mb-4 px-3 py-2.5 rounded-lg bg-red-50 border border-red-100 text-[13px] text-red-700" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-[13px] font-medium text-gray-700 mb-1.5">E-posta</span>
              <span className="relative block">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-9"
                />
              </span>
            </label>

            <label className="block">
              <span className="block text-[13px] font-medium text-gray-700 mb-1.5">Şifre</span>
              <span className="relative block">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </span>
            </label>

            {code !== null && (
              <label className="block">
                <span className="block text-[13px] font-medium text-gray-700 mb-1.5">Doğrulama kodu</span>
                <input
                  autoFocus
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  className="input-field tracking-[0.3em]"
                />
                <span className="block mt-1 text-xs text-gray-500">Telefonunuzdaki doğrulama uygulamasında görünen 6 hane.</span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[14px] font-medium flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? 'Giriş yapılıyor…' : 'Giriş yap'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
