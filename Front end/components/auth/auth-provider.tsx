'use client';

import * as React from 'react';
import Link from 'next/link';
import { SliderCaptcha } from './slider-captcha';
import {
  getProfile,
  loginAccount,
  logoutAccount,
  resetPassword,
  sendVerificationCode,
  verifyResetCode,
  type AuthUser,
} from '@/lib/auth';

type AuthView = 'login' | 'forgot';

interface AuthContextValue {
  isAuthenticated: boolean;
  user: AuthUser | null;
  openAuth: (view?: AuthView) => void;
  closeAuth: () => void;
  authView: AuthView;
  setAuthView: (view: AuthView) => void;
  login: (user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const AUTH_EVENT = 'auth:open';
const AUTH_VIEW_EVENT = 'auth:view';
const AUTH_STORAGE_KEY = 'auth_user';

function readStoredUser(): AuthUser | null {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object' && parsed.id) return parsed as AuthUser;
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [authView, setAuthView] = React.useState<AuthView>('login');
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const login = React.useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    setIsAuthenticated(true);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    setIsModalOpen(false);
  }, []);

  const logout = React.useCallback(() => {
    setUser((current) => {
      if (current?.id) {
        logoutAccount(current.id).catch(() => {});
      }
      return null;
    });
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }, []);

  // Restore session from localStorage and refresh profile from Supabase
  React.useEffect(() => {
    const stored = readStoredUser();
    if (!stored) return;
    setUser(stored);
    setIsAuthenticated(true);
    getProfile(stored.id)
      .then((fresh) => {
        setUser(fresh);
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(fresh));
      })
      .catch(() => {
        setUser(null);
        setIsAuthenticated(false);
        localStorage.removeItem(AUTH_STORAGE_KEY);
      });
  }, []);

  // Listen for custom events (allow any component to trigger modal)
  React.useEffect(() => {
    const handleOpen = (e: Event) => {
      const customEvent = e as CustomEvent<AuthView | undefined>;
      if (customEvent.detail) setAuthView(customEvent.detail);
      setIsModalOpen(true);
    };
    const handleViewChange = (e: Event) => {
      const customEvent = e as CustomEvent<AuthView>;
      setAuthView(customEvent.detail);
    };
    window.addEventListener(AUTH_EVENT, handleOpen);
    window.addEventListener(AUTH_VIEW_EVENT, handleViewChange);
    return () => {
      window.removeEventListener(AUTH_EVENT, handleOpen);
      window.removeEventListener(AUTH_VIEW_EVENT, handleViewChange);
    };
  }, []);

  const openAuth = React.useCallback((view?: AuthView) => {
    if (view) setAuthView(view);
    setIsModalOpen(true);
  }, []);

  const closeAuth = React.useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      isAuthenticated,
      user,
      openAuth,
      closeAuth,
      authView,
      setAuthView,
      login,
      logout,
    }),
    [isAuthenticated, user, openAuth, closeAuth, authView, login, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {/* Portal-style modal mount point */}
      {isModalOpen && <AuthModalHost />}
    </AuthContext.Provider>
  );
}

// Internal host that reads context
function AuthModalHost() {
  const ctx = useAuth();
  return (
    <div className="fixed inset-0 z-[100]">
      {/* Semi-transparent overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={ctx.closeAuth}
      />
      {/* Modal content */}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <AuthModalContent />
      </div>
    </div>
  );
}

function AuthModalContent() {
  const ctx = useAuth();
  const [slidePassed, setSlidePassed] = React.useState(false);

  // Reset captcha when view changes
  React.useEffect(() => {
    setSlidePassed(false);
  }, [ctx.authView]);

  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-background shadow-2xl ring-1 ring-border/60 animate-in fade-in zoom-in-95 duration-200">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-sky-500 to-cyan-400" />
      {/* Close button */}
      <button
        onClick={ctx.closeAuth}
        className="absolute right-3 top-3 z-10 rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      <div className="p-8">
        {ctx.authView === 'login' && (
          <LoginView
            slidePassed={slidePassed}
            setSlidePassed={setSlidePassed}
            onLogin={ctx.login}
            onSwitchView={ctx.setAuthView}
            onClose={ctx.closeAuth}
          />
        )}
        {ctx.authView === 'forgot' && (
          <ForgotView onSwitchView={ctx.setAuthView} />
        )}
      </div>
    </div>
  );
}

// ============ Login View ============
function LoginView({
  slidePassed,
  setSlidePassed,
  onLogin,
  onSwitchView,
  onClose,
}: {
  slidePassed: boolean;
  setSlidePassed: (v: boolean) => void;
  onLogin: (user: AuthUser) => void;
  onSwitchView: (view: AuthView) => void;
  onClose: () => void;
}) {
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [remember, setRemember] = React.useState(true);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  // 加载已保存的账号密码
  React.useEffect(() => {
    const saved = localStorage.getItem('auth_credentials');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data.username) setUsername(data.username);
        if (data.password) setPassword(data.password);
        if (data.remember !== undefined) setRemember(Boolean(data.remember));
      } catch {
        localStorage.removeItem('auth_credentials');
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim()) return setError('请输入用户名或邮箱');
    if (!password) return setError('请输入密码');
    if (!slidePassed) return setError('请先完成滑动验证');

    setLoading(true);
    try {
      const user = await loginAccount(username.trim(), password);
      // 记住密码
      if (remember) {
        localStorage.setItem('auth_credentials', JSON.stringify({
          username: username.trim(),
          password,
          remember: true,
        }));
      } else {
        localStorage.removeItem('auth_credentials');
      }
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请稍后重试');
      setSlidePassed(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-center mb-2">用户登录</h2>
      <p className="text-sm text-muted-foreground text-center mb-6">
        访问帮助中心需要先登录账号
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            placeholder="用户名或邮箱（演示账号: demo）"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full h-10 px-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>
        <div>
          <input
            type="password"
            placeholder="密码（演示密码: 123456）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-10 px-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>

        {/* Sliding captcha */}
        <div>
          <SliderCaptcha
            key={slidePassed ? 'passed' : 'pending'}
            onSuccess={() => setSlidePassed(true)}
            onFail={() => setSlidePassed(false)}
          />
        </div>

        {error && (
          <div className="text-sm text-destructive">{error}</div>
        )}

        <div className="flex items-center">
          <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-input"
            />
            记住密码
          </label>
        </div>

        <button
          type="button"
          onClick={() => {
            setUsername('demo');
            setPassword('123456');
            setError('');
          }}
          className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          使用演示账号一键填充（demo / 123456）
        </button>

        <button
          type="submit"
          disabled={loading || !slidePassed}
          className="w-full h-10 rounded-lg bg-gradient-to-r from-primary to-sky-500 text-primary-foreground text-sm font-medium shadow-md shadow-primary/25 transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? '登录中...' : '登录'}
        </button>
      </form>

      <div className="flex items-center justify-between mt-5 text-sm">
        <Link
          href="/register"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          注册
        </Link>
        <button
          onClick={() => onSwitchView('forgot')}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          忘记密码
        </button>
      </div>
    </div>
  );
}

// ============ Forgot Password View ============
function ForgotView({
  onSwitchView,
}: {
  onSwitchView: (view: AuthView) => void;
}) {
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [codeHint, setCodeHint] = React.useState('');
  const [success, setSuccess] = React.useState(false);
  const [countdown, setCountdown] = React.useState(0);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const requestCode = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('请输入有效的邮箱地址');
      return false;
    }
    setError('');
    setLoading(true);
    try {
      const result = await sendVerificationCode(email.trim(), 'reset_password');
      setCodeHint(result.code || '');
      setCountdown(60);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '发送验证码失败，请稍后重试');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const sendCode = async () => {
    if (countdown > 0 || loading) return;
    const ok = await requestCode();
    if (ok) setStep(2);
  };

  const handleResend = async () => {
    if (countdown > 0 || loading) return;
    const ok = await requestCode();
    if (ok) setCode('');
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('请输入有效的邮箱地址');
    if (!code || code.length !== 6) return setError('请输入 6 位验证码');
    setLoading(true);
    try {
      await verifyResetCode(email.trim(), code);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : '验证码校验失败');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) return setError('密码至少 6 位');
    if (newPassword !== confirmPassword) return setError('两次密码不一致');

    setLoading(true);
    try {
      await resetPassword(email.trim(), code, newPassword);
      setSuccess(true);
      setTimeout(() => {
        onSwitchView('login');
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : '密码重置失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-center mb-6">找回密码</h2>

      {/* Steps indicator */}
      <div className="flex items-center justify-center gap-2 mb-6 text-xs">
        {[1, 2, 3].map((s) => (
          <React.Fragment key={s}>
            <div
              className={
                'h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium ' +
                (step >= s
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground')
              }
            >
              {s}
            </div>
            {s < 3 && (
              <div
                className={
                  'h-0.5 w-8 ' +
                  (step > s ? 'bg-primary' : 'bg-muted')
                }
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {step === 1 && (
        <form onSubmit={(e) => { e.preventDefault(); sendCode(); }} className="space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            请输入注册邮箱，我们将发送验证码到您的邮箱
          </p>
          <input
            type="email"
            placeholder="请输入注册邮箱"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-10 px-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          {error && <div className="text-sm text-destructive">{error}</div>}
          <button
            type="submit"
            disabled={loading || countdown > 0}
            className="w-full h-10 rounded-lg bg-gradient-to-r from-primary to-sky-500 text-primary-foreground text-sm font-medium shadow-md shadow-primary/25 transition-all hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? '发送中...' : countdown > 0 ? `${countdown}s 后重发` : '发送验证码'}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            验证码已发送至 <span className="text-foreground">{email}</span>
          </p>
          {codeHint && (
            <div className="rounded-md bg-primary/10 px-3 py-2 text-center text-xs text-primary">
              演示环境验证码：<span className="font-semibold tracking-widest">{codeHint}</span>
              <button
                type="button"
                onClick={() => setCode(codeHint)}
                className="ml-2 underline underline-offset-2"
              >
                填入
              </button>
            </div>
          )}
          <input
            type="text"
            placeholder="请输入 6 位验证码"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full h-10 px-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          {error && <div className="text-sm text-destructive">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-lg bg-gradient-to-r from-primary to-sky-500 text-primary-foreground text-sm font-medium shadow-md shadow-primary/25 transition-all hover:brightness-110 disabled:opacity-60"
          >
            {loading ? '校验中...' : '下一步'}
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={loading || countdown > 0}
            className="w-full h-9 text-sm text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            {countdown > 0 ? `${countdown}s 后重新发送` : '重新发送验证码'}
          </button>
        </form>
      )}

      {step === 3 && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            请设置新密码
          </p>
          <input
            type="password"
            placeholder="新密码（至少 6 位）"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full h-10 px-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          <input
            type="password"
            placeholder="确认新密码"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full h-10 px-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
          {error && <div className="text-sm text-destructive">{error}</div>}
          {success && (
            <div className="text-sm text-green-600 text-center">
              密码重置成功！即将返回登录...
            </div>
          )}
          {!success && (
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-lg bg-gradient-to-r from-primary to-sky-500 text-primary-foreground text-sm font-medium shadow-md shadow-primary/25 transition-all hover:brightness-110 disabled:opacity-60"
            >
              {loading ? '提交中...' : '重置密码'}
            </button>
          )}
        </form>
      )}

      <div className="text-center mt-5 text-sm">
        <button
          onClick={() => onSwitchView('login')}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          返回登录
        </button>
      </div>
    </div>
  );
}

// ============ Hook ============
export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// Dispatch helper for non-React contexts
export function openAuthModal(view?: AuthView) {
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: view }));
}
