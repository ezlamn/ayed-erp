import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const { login, register, loading, authError } = useApp();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * -20;
      setMousePos({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!email.trim() || !password) {
      setLocalError('Please enter email and password');
      return;
    }
    if (!isLogin && !fullName.trim()) {
      setLocalError('Please enter your full name');
      return;
    }
    const ok = isLogin
      ? await login(email.trim(), password)
      : await register(fullName.trim(), email.trim(), password);
    if (!ok && !authError) setLocalError('Authentication failed');
  };

  const displayError = localError || authError;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%', background: 'var(--bg-primary)', fontFamily: 'var(--font-en)' }}>

      <div style={{ flex: '1', display: 'flex', flexDirection: 'column', padding: '40px', background: 'var(--bg-secondary)', position: 'relative', overflow: 'hidden', zIndex: 2 }}>

        <div style={{ marginBottom: '64px' }}>
          <img src="/logo.svg" alt="Ayed Academy" style={{ height: '60px' }} />
        </div>

        <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-1)', marginBottom: '8px', letterSpacing: '-1px' }}>
                {isLogin ? 'Welcome Back!' : 'Create an Account'}
              </h1>
              <p style={{ color: 'var(--text-3)', fontSize: '15px', fontWeight: '500' }}>
                {isLogin ? 'Enter your details to access your workspace.' : "It's Simple and Easy!!"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setLocalError(''); }}
              style={{ padding: '8px 20px', borderRadius: '12px', border: '1px solid var(--primary)', background: 'transparent', color: 'var(--primary)', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
            >
              {isLogin ? 'Sign Up' : 'Log In'}
            </button>
          </div>

          {displayError && (
            <div style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '12px', background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: '13px', fontWeight: '600' }}>
              {displayError}
            </div>
          )}

          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

            {!isLogin && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-2)' }}>Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  style={{ padding: '16px 20px', borderRadius: '16px', border: '1px solid var(--border)', background: 'var(--bg-primary)', fontSize: '15px', color: 'var(--text-1)', outline: 'none' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-2)' }}>Email or Username</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ceo01 or ceo01@ayed.academy"
                autoComplete="username"
                style={{ padding: '16px 20px', borderRadius: '16px', border: '1px solid var(--border)', background: 'var(--bg-primary)', fontSize: '15px', color: 'var(--text-1)', outline: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-2)' }}>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                style={{ padding: '16px 20px', borderRadius: '16px', border: '1px solid var(--border)', background: 'var(--bg-primary)', fontSize: '15px', color: 'var(--text-1)', outline: 'none' }}
              />
              {isLogin && (
                <p style={{ fontSize: '11px', color: 'var(--text-3)', margin: '4px 0 0' }}>
                  Demo: <strong>ceo01@ayed.academy</strong> / <strong>Ayed123!</strong>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '16px', borderRadius: '16px', background: 'var(--primary)', color: '#ffffff',
                fontSize: '16px', fontWeight: '800', border: 'none', cursor: loading ? 'wait' : 'pointer', marginTop: '16px',
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? 'Please wait...' : (isLogin ? 'Log In' : 'Create Account')}
            </button>
          </form>
        </div>
      </div>

      <div style={{ flex: '1.2', background: 'var(--bg-tertiary)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', perspective: '1000px' }}>
        <div style={{
          position: 'absolute', top: '10%', right: '10%', width: '600px', height: '600px', borderRadius: '50%', background: 'var(--primary)', filter: 'blur(100px)', opacity: 0.15,
          transform: `translate(${mousePos.x * 2}px, ${-mousePos.y * 2}px)`,
        }} />
        <div style={{
          position: 'absolute', bottom: '10%', left: '10%', width: '400px', height: '400px', borderRadius: '50%', background: 'var(--success)', filter: 'blur(100px)', opacity: 0.15,
          transform: `translate(${-mousePos.x * 3}px, ${mousePos.y * 3}px)`,
        }} />

        <div style={{
          position: 'relative', zIndex: 10, textAlign: 'center', maxWidth: '440px',
          background: 'var(--bg-glass)', backdropFilter: 'blur(20px)', padding: '60px 40px', borderRadius: '32px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-xl)',
          transform: `rotateX(${mousePos.y}deg) rotateY(${mousePos.x}deg)`, transformStyle: 'preserve-3d',
        }}>
          <div style={{
            width: '140px', height: '140px', background: 'var(--bg-secondary)', borderRadius: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 32px auto',
          }}>
            <img src="/logo.svg" alt="Ayed Academy" style={{ width: '100px', objectFit: 'contain' }} />
          </div>
          <h2 style={{ fontSize: '36px', fontWeight: '900', color: 'var(--text-1)', marginBottom: '16px', lineHeight: 1.2 }}>Manage Your IT Assets & Team Setup Seamlessly.</h2>
          <p style={{ fontSize: '16px', color: 'var(--text-2)', lineHeight: 1.6 }}>Ayed Academy ERP brings everything together. Tasks, Inventory, and Communications in one unified dashboard.</p>
        </div>
      </div>
    </div>
  );
}
