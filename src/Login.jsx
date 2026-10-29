import { useState } from 'react';
import { ArrowRight, Package, ShieldCheck, Truck } from 'lucide-react';
import { api } from './api.js';
import { Brand, Field } from './components.jsx';
import RouteMap from './RouteMap.jsx';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      onLogin((await api('/auth/login', { method: 'POST', body: { username, password } })).user);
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
            <span className="live-dot" /> A LITTLE CLOSER, EVERY DELIVERY
          </span>
          <h1>
            Across the city.
            <br />
            Closer to <em>you.</em>
          </h1>
          <p>
            From a thoughtful little gift to your everyday essentials. We connect people, one parcel
            at a time.
          </p>
          <div className="login-map">
            <RouteMap compact />
          </div>
          <div className="login-promises">
            <span>
              <Truck size={17} /> Local by heart
            </span>
            <span>
              <ShieldCheck size={17} /> Every step, in sight
            </span>
          </div>
        </div>
        <footer>
          HONG KONG, DELIVERED WITH CARE. <span>EST. 2026</span>
        </footer>
      </section>
      <section className="login-panel">
        <div className="login-panel-top">
          <span className="prototype-tag">PHASE 01 · LOCAL PROTOTYPE</span>
          <span>香港 / HK</span>
        </div>
        <div className="login-form-wrap">
          <span className="section-kicker">YOUR NEIGHBOURHOOD PARCEL SERVICE</span>
          <h2>Welcome back.</h2>
          <p className="muted">Sign in to follow your next delivery.</p>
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
                {error}
              </div>
            )}
            <button className="button primary login-submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
              <ArrowRight size={18} />
            </button>
          </form>
          <div className="demo-card">
            <Package size={19} />
            <div>
              <strong>A small demo, a whole delivery journey.</strong>
              <p>
                Try <b>alice</b>, <b>bob</b>, <b>charlie</b> or <b>operator</b>
                <br />
                Password: <code>ParcelDemo!24</code>
              </p>
              <span>Synthetic accounts and parcels only.</span>
            </div>
          </div>
        </div>
        <footer>Thomas Express is an independent educational prototype.</footer>
      </section>
    </div>
  );
}
