import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { Button } from '../../components/ui/UI';
import styles from './Auth.module.css';
import toast from 'react-hot-toast';

// ─── Login ───
export function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(form.email, form.password);
    if (result.success) {
      toast.success('Welcome back! 👋');
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.bg} />
      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <div className={styles.logoIcon}>👋</div>
          <h1 className={styles.logoText}>HaloPal</h1>
        </div>
        <h2 className={styles.title}>Sign In</h2>
        <p className={styles.subtitle}>Continue your language learning journey</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>Email</label>
            <input
              type="email" className={styles.input} placeholder="you@email.com"
              value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required autoComplete="email"
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Password</label>
            <input
              type="password" className={styles.input} placeholder="••••••••"
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required autoComplete="current-password"
            />
          </div>
          <Button type="submit" variant="gradient" size="lg" loading={isLoading} style={{ width: '100%' }}>
            Sign In
          </Button>
        </form>

        <p className={styles.switchText}>
          Don't have an account? <Link to="/register" className={styles.link}>Sign up for free</Link>
        </p>
      </div>
    </div>
  );
}

// ─── Register ───
export function Register() {
  const LANGUAGES = ['Indonesian','English','Japanese','Mandarin','Korean','French','German','Arabic','Spanish'];
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '', email: '', password: '',
    nativeLanguage: '', learningLanguages: [], level: 'beginner',
  });
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const toggleLang = (lang) => {
    setForm(f => ({
      ...f,
      learningLanguages: f.learningLanguages.includes(lang)
        ? f.learningLanguages.filter(l => l !== lang)
        : [...f.learningLanguages, lang],
    }));
  };

  const handleSubmit = async () => {
    if (!form.nativeLanguage) return toast.error('Please select your native language');
    if (!form.learningLanguages.length) return toast.error('Select at least 1 language to learn');
    const result = await register(form);
    if (result.success) {
      toast.success('Account created! Welcome 🎉');
      navigate('/dashboard');
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.bg} />
      <div className={styles.card}>
        <div className={styles.logoWrap}>
          <div className={styles.logoIcon}>👋</div>
          <h1 className={styles.logoText}>HaloPal</h1>
        </div>

        {/* Step indicators */}
        <div className={styles.steps}>
          {[1,2].map(n => (
            <div key={n} className={styles.stepWrap}>
              <div className={`${styles.stepDot} ${step >= n ? styles.stepActive : ''}`}>{n}</div>
              {n < 2 && <div className={`${styles.stepLine} ${step > n ? styles.stepLineActive : ''}`} />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <>
            <h2 className={styles.title}>Create a free account</h2>
            <p className={styles.subtitle}>Join the global language learning community</p>
            <form className={styles.form} onSubmit={e => { e.preventDefault(); if (!form.name || !form.email || !form.password) return toast.error('Please fill in all fields'); if (form.password.length < 6) return toast.error('Password must be at least 6 characters'); setStep(2); }}>
              <div className={styles.field}>
                <label className={styles.label}>Full Name</label>
                <input className={styles.input} placeholder="Your name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Email</label>
                <input type="email" className={styles.input} placeholder="you@email.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Password</label>
                <input type="password" className={styles.input} placeholder="Min. 6 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
              </div>
              <Button type="submit" variant="gradient" size="lg" style={{ width: '100%' }}>Continue →</Button>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className={styles.title}>Language Setup</h2>
            <p className={styles.subtitle}>Tell us about your language skills</p>
            <div className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label}>Your Native Language</label>
                <div className={styles.langGrid}>
                  {LANGUAGES.map(l => (
                    <button key={l} type="button"
                      className={`${styles.langChip} ${form.nativeLanguage === l ? styles.chipActive : ''}`}
                      onClick={() => setForm(f => ({ ...f, nativeLanguage: l }))}>{l}</button>
                  ))}
                </div>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Languages I Want to Learn</label>
                <div className={styles.langGrid}>
                  {LANGUAGES.filter(l => l !== form.nativeLanguage).map(l => (
                    <button key={l} type="button"
                      className={`${styles.langChip} ${form.learningLanguages.includes(l) ? styles.chipActive : ''}`}
                      onClick={() => toggleLang(l)}>{l}</button>
                  ))}
                </div>
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Language Level</label>
                <div className={styles.levelRow}>
                  {[['beginner','🌱 Beginner'],['intermediate','📚 Intermediate'],['advanced','🏆 Advanced']].map(([v,l]) => (
                    <button key={v} type="button"
                      className={`${styles.levelBtn} ${form.level === v ? styles.levelActive : ''}`}
                      onClick={() => setForm(f => ({ ...f, level: v }))}>{l}</button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <Button variant="ghost" size="lg" onClick={() => setStep(1)} style={{ flex: 1 }}>← Back</Button>
                <Button variant="gradient" size="lg" loading={isLoading} onClick={handleSubmit} style={{ flex: 2 }}>Create Account 🎉</Button>
              </div>
            </div>
          </>
        )}

        <p className={styles.switchText}>
          Already have an account? <Link to="/login" className={styles.link}>Sign In di sini</Link>
        </p>
      </div>
    </div>
  );
}
