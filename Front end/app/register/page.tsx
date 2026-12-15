'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, ShieldCheck, Lock, ChevronRight, ArrowLeft, User } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { registerAccount, sendVerificationCode } from '@/lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const { login, openAuth } = useAuth();

  const [nickname, setNickname] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [agree, setAgree] = React.useState(false);
  const [error, setError] = React.useState('');
  const [codeHint, setCodeHint] = React.useState('');
  const [countdown, setCountdown] = React.useState(0);
  const [sending, setSending] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const sendCode = async () => {
    if (countdown > 0 || sending) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('请输入有效的邮箱地址');
      return;
    }
    setError('');
    setSending(true);
    try {
      const result = await sendVerificationCode(email.trim(), 'register');
      setCodeHint(result.code || '');
      setCountdown(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : '发送验证码失败，请稍后重试');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nickname.trim()) return setError('请输入昵称');
    if (nickname.trim().length < 2 || nickname.trim().length > 20) {
      return setError('昵称长度需为 2-20 个字符');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('请输入有效的邮箱地址');
    if (!code || code.length !== 6) return setError('请输入 6 位验证码');
    if (password.length < 6) return setError('密码至少 6 位');
    if (password !== confirmPassword) return setError('两次密码不一致');
    if (!agree) return setError('请先同意用户协议');

    setLoading(true);
    try {
      const user = await registerAccount({
        nickname: nickname.trim(),
        email: email.trim(),
        password,
        code,
      });
      login(user);
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors';

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col items-center bg-muted/40 px-4 pb-16 pt-6">
      <div className="w-full max-w-[380px]">
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          返回首页
        </Link>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="relative w-full overflow-hidden rounded-2xl border border-border/70 bg-background px-7 pb-8 pt-7 shadow-lg shadow-primary/5"
        >
        {/* 顶部渐变装饰条 */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-sky-500 to-cyan-400" />
        {/* 顶部图标 */}
        <div className="mb-4 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/[0.15] to-cyan-500/10 text-primary ring-1 ring-inset ring-primary/10">
            <ShieldCheck className="h-7 w-7" />
          </div>
        </div>

        <h1 className="text-center text-2xl font-bold">注册账号</h1>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          注册后即可访问帮助中心与更多资源
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {/* 昵称 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">昵称</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="请输入昵称（2-20 个字符）"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* 邮箱 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">邮箱</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="email"
                placeholder="请输入邮箱"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* 邮件验证码 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">邮件验证码</label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="请输入验证码"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={inputClass}
              />
              <button
                type="button"
                onClick={sendCode}
                disabled={countdown > 0 || sending}
                className="h-10 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? '发送中...' : countdown > 0 ? `${countdown}s` : '获取验证码'}
              </button>
            </div>
            {codeHint && (
              <div className="flex items-center gap-2 rounded-md bg-primary/10 px-3 py-2 text-xs text-primary">
                <span>演示环境验证码：<span className="font-semibold tracking-widest">{codeHint}</span></span>
                <button
                  type="button"
                  onClick={() => setCode(codeHint)}
                  className="ml-auto underline underline-offset-2"
                >
                  填入
                </button>
              </div>
            )}
          </div>

          {/* 设置密码 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">设置密码</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                placeholder="至少 6 位"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* 确认密码 */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">确认密码</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                placeholder="请再次输入密码"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {error && <div className="text-xs text-destructive">{error}</div>}

          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="h-4 w-4 flex-shrink-0 rounded border-input"
            />
            <span>
              我已阅读并同意
              <a href="#" className="text-primary hover:underline">《用户协议》</a>
              和
              <a href="#" className="text-primary hover:underline">《隐私政策》</a>
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-primary to-sky-500 text-sm font-medium text-primary-foreground shadow-md shadow-primary/25 transition-all hover:shadow-lg hover:shadow-primary/30 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? '注册中...' : '注册并登录'}
            {!loading && <ChevronRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="transition-colors hover:text-foreground"
          >
            返回登录
          </button>
          <button
            type="button"
            onClick={() => openAuth('forgot')}
            className="transition-colors hover:text-foreground"
          >
            忘记密码
          </button>
        </div>
        </motion.div>
      </div>
    </div>
  );
}
