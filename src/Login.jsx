import { useState } from 'react';
import { ArrowRight, Package, ShieldCheck, Truck } from 'lucide-react';
import { api } from './api.js';
import { Brand, Field } from './components.jsx';
import RouteMap from './RouteMap.jsx';
import { LanguageSelector, useLanguage } from './Language.jsx';

export default function Login({ onLogin }) {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      onLogin(await api('/auth/login', { method: 'POST', body: { username, password } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <Brand />
        <div className="login-story-content">
          <span className="eyebrow">
            <span className="live-dot" /> {t('A LITTLE CLOSER, EVERY DELIVERY')}
          </span>
          <p className="story-title">
            {t('Across the city.')}
            <br />
            {t('Closer to')} <em>{t('you.')}</em>
          </p>
          <p>
            {t(
              'From a thoughtful little gift to your everyday essentials. We connect people, one parcel at a time.',
            )}
          </p>
          <div className="login-map">
            <RouteMap compact />
          </div>
          <div className="login-promises">
            <span>
              <Truck size={17} /> {t('Local by heart')}
            </span>
            <span>
              <ShieldCheck size={17} /> {t('Every step, in sight')}
            </span>
          </div>
        </div>
        <footer>
          {t('HONG KONG, DELIVERED WITH CARE.')} <span>{t('EST. 2026')}</span>
        </footer>
      </section>
      <section className="login-panel">
        <div className="login-panel-top">
          <span className="prototype-tag">{t('PHASE 01 · LOCAL PROTOTYPE')}</span>
          <LanguageSelector />
        </div>
        <div className="login-form-wrap">
          <span className="section-kicker">{t('YOUR NEIGHBOURHOOD PARCEL SERVICE')}</span>
          <h1>{t('Welcome back.')}</h1>
          <p className="muted">{t('Sign in to follow your next delivery.')}</p>
          <form onSubmit={submit} className="login-form">
            <Field
              name="username"
              label="Username"
              autoComplete="username"
              required
              maxLength={80}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your username"
            />
            <Field
              name="password"
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              maxLength={200}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
            />
            {error && (
              <div className="error-banner" role="alert">
                {t(error)}
              </div>
            )}
            <button className="button primary login-submit" disabled={busy}>
              {t(busy ? 'Signing in…' : 'Sign in')}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="demo-card">
            <Package size={19} />
            <div>
              <strong>{t('A small demo, a whole delivery journey.')}</strong>
              <p>
                {t('Demo accounts:')} <b>alice</b>, <b>bob</b>, <b>charlie</b>, <b>operator</b>
                <br />
                {t('Password:')} <code>ParcelDemo!24</code>
              </p>
              <span>{t('Synthetic accounts and parcels only.')}</span>
            </div>
          </div>
        </div>
        <footer>{t('Thomas Express is an independent educational prototype.')}</footer>
      </section>
    </div>
  );
}
