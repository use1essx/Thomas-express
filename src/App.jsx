import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  Send,
  Truck,
} from 'lucide-react';
import { isComplete } from '../shared/catalog.js';
import { api, navigate } from './api.js';
import { Brand, Busy, ParcelTable } from './components.jsx';
import Login from './Login.jsx';
import NewShipment from './NewShipment.jsx';
import ParcelDetail from './ParcelDetail.jsx';
import RouteMap from './RouteMap.jsx';
import { LanguageSelector, useLanguage } from './Language.jsx';

function useRoute() {
  const [route, setRoute] = useState(window.location.hash.slice(1) || '/');
  useEffect(() => {
    const change = () => setRoute(window.location.hash.slice(1) || '/');
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return route;
}

function Workspace({ user, onLogout }) {
  const { t } = useLanguage();
  const route = useRoute();
  const [shipments, setShipments] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [metadata, setMetadata] = useState({ points: [], locations: [] });
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const refresh = () => setRevision((n) => n + 1);
  useEffect(() => {
    let active = true;
    setError('');
    Promise.all([
      api(user.isOperator ? '/operations/shipments' : '/shipments'),
      api('/contacts'),
      api('/pickup-points'),
    ])
      .then(([parcels, people, meta]) => {
        if (active) {
          setShipments(parcels.shipments);
          setContacts(people.contacts);
          setMetadata(meta);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, revision, user.isOperator]);
  async function signOut() {
    setLoggingOut(true);
    try {
      await api('/auth/logout', { method: 'POST', body: {} });
      navigate('/');
      onLogout();
    } catch (err) {
      setError(err.message);
      setLoggingOut(false);
    }
  }
  const isOperations = route === '/operations' && user.isOperator;
  const detailMatch = route.match(/^\/parcels\/([a-f0-9]{24})$/i);
  const visible = shipments.filter(
    (s) =>
      (isOperations || tab === 'all' || (tab === 'sent' ? s.senderId : s.receiverId) === user.id) &&
      `${s.trackingNumber} ${s.description} ${s.receiverName} ${s.origin.name} ${s.destination.name}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const total = shipments.length,
    travelling = shipments.filter(
      (s) => !isComplete(s.status) && s.status !== 'pending_collection',
    ).length,
    ready = shipments.filter((s) => s.status === 'ready_for_pickup').length,
    completed = shipments.filter((s) => isComplete(s.status)).length;
  const featured =
    shipments.find((s) => !isComplete(s.status) && s.status !== 'pending_collection') ??
    shipments[0];
  return (
    <div className="app-layout">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        {t('Skip to content')}
      </a>
      <aside className="sidebar">
        <Brand />
        <span className="sidebar-label">{t('YOUR WORKSPACE')}</span>
        <nav aria-label={t('Main navigation')}>
          <button
            className={route !== '/new' && !isOperations ? 'active' : ''}
            onClick={() => navigate('/')}
          >
            <LayoutDashboard size={19} /> {t('Overview')}
            <span className="nav-active-dot" />
          </button>
          <button className={route === '/new' ? 'active' : ''} onClick={() => navigate('/new')}>
            <Send size={19} /> {t('Create shipment')}
          </button>
          {user.isOperator && (
            <button
              className={isOperations ? 'active' : ''}
              onClick={() => navigate('/operations')}
            >
              <Truck size={19} /> {t('Operations')}
            </button>
          )}
        </nav>
        <div className="sidebar-note">
          <span className="small-route-line">
            <i />
            <i />
            <i />
          </span>
          <h3>{t('A city of connections.')}</h3>
          <p>{t('A little care goes a long way. Thanks for sending with us.')}</p>
          <span>{t('LOCAL DELIVERY, HUMAN TOUCH.')}</span>
        </div>
        <div className="sidebar-bottom">
          <span className="avatar">{user.displayName[0]}</span>
          <div>
            <strong>{user.displayName}</strong>
            <small>{t(user.isOperator ? 'Demo operator' : 'Personal account')}</small>
          </div>
          <button
            className="icon-button"
            aria-label={t('Sign out')}
            onClick={signOut}
            disabled={loggingOut}
          >
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            {t('Workspace')} <span>/</span>{' '}
            <strong>
              {t(
                detailMatch
                  ? 'Parcel details'
                  : route === '/new'
                    ? 'Create shipment'
                    : isOperations
                      ? 'Operations'
                      : 'Overview',
              )}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="service-tag">
              <i /> {t('Hong Kong local')}
            </span>
            <LanguageSelector />
            <span className="prototype-tag">{t('DEMO')}</span>
            <span className="topbar-avatar">{user.displayName[0]}</span>
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          {error && (
            <div className="error-banner" role="alert">
              {t(error)}
              <button className="text-button" onClick={refresh}>
                {t('Try again')}
              </button>
            </div>
          )}
          {loading ? (
            <Busy />
          ) : route === '/new' ? (
            <NewShipment
              user={user}
              contacts={contacts}
              points={metadata.points}
              locations={metadata.locations}
              onCreated={refresh}
            />
          ) : detailMatch ? (
            <ParcelDetail
              key={detailMatch[1]}
              id={detailMatch[1]}
              user={user}
              onChanged={refresh}
            />
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <span className="section-kicker">
                    {isOperations
                      ? t('THE PARCEL DESK')
                      : t('Hello, {name}', { name: user.displayName.split(' ')[0] })}
                  </span>
                  <h1>
                    {t(isOperations ? 'Keep the city moving.' : 'Your parcels, in good hands.')}
                  </h1>
                  <p>
                    {t(
                      isOperations
                        ? 'Assign, collect and hand over. One clear step at a time.'
                        : 'A little overview of everything coming and going.',
                    )}
                  </p>
                </div>
                <button className="button primary" onClick={() => navigate('/new')}>
                  <Plus size={18} /> {t('Create shipment')}
                </button>
              </div>
              <section className="stats-grid" aria-label={t('Parcel summary')}>
                {[
                  [Package, total, 'All parcels', 'Your delivery stories', 'neutral'],
                  [Truck, travelling, 'On the move', 'A little closer to arrival', 'orange'],
                  [MapPin, ready, 'Ready for pickup', 'Waiting at a nearby point', 'violet'],
                  [Check, completed, 'Safely delivered', 'Good things have arrived', 'green'],
                ].map(([Icon, value, title, subtitle, color]) => (
                  <div className="stat-card" key={title}>
                    <div className="stat-top">
                      <span>{t(title)}</span>
                      <span className={`stat-icon stat-${color}`}>
                        <Icon size={17} />
                      </span>
                    </div>
                    <strong>{String(value).padStart(2, '0')}</strong>
                    <small>{t(subtitle)}</small>
                  </div>
                ))}
              </section>
              {!isOperations && (
                <section className="overview-grid">
                  <div className="delivery-story">
                    <span className="story-kicker">
                      <span className="live-dot" /> {t('MADE FOR YOUR EVERYDAY')}
                    </span>
                    <h2>
                      {t('Big city.')}
                      <br />
                      <span>{t('Little distances.')}</span>
                    </h2>
                    <p>
                      {t('From your doorstep to their happy place.')}
                      <br />
                      {t('Local parcels, thoughtfully delivered.')}
                    </p>
                    <button className="story-link" onClick={() => navigate('/new')}>
                      {t('Send a little something')} <ArrowUpRight size={17} />
                    </button>
                    <div className="parcel-illustration" aria-hidden="true">
                      <div className="illustration-orbit orbit-one" />
                      <div className="illustration-orbit orbit-two" />
                      <div className="illustration-dot dot-one" />
                      <div className="illustration-dot dot-two" />
                      <div className="box-top" />
                      <div className="box-front">
                        <span className="box-tape" />
                        <span className="box-label">
                          thomas
                          <br />
                          <b>express.</b>
                        </span>
                        <span className="box-arrow">↗</span>
                      </div>
                      <div className="box-side" />
                      <div className="box-bottom-shadow" />
                    </div>
                    <span className="story-bottom">
                      {t('HONG KONG')} <span>22.3193° N · 114.1694° E</span>
                    </span>
                  </div>
                  <section className="panel network-panel">
                    <div className="panel-heading">
                      <h2>{t('Your local connections')}</h2>
                      <span className="subtle-tag">{t('ROUTE PREVIEW')}</span>
                    </div>
                    <RouteMap shipment={featured} compact />
                    <div className="network-footer">
                      <span>
                        <span className="live-dot" /> {t('A small city. A connected network.')}
                      </span>
                      {featured && (
                        <button
                          className="text-button"
                          onClick={() => navigate(`/parcels/${featured.id}`)}
                        >
                          {t('View parcel')} <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  </section>
                </section>
              )}
              <section className="panel shipments-panel">
                <div className="shipments-heading">
                  <div>
                    <h2>
                      {t(isOperations ? 'Delivery queue' : 'Your parcels')}{' '}
                      <span className="count-badge">{total}</span>
                    </h2>
                    <p>
                      {t(
                        isOperations
                          ? 'Select a parcel to record its next step.'
                          : 'Every parcel has a journey. Here is yours.',
                      )}
                    </p>
                  </div>
                  <button
                    className="icon-button"
                    aria-label={t('Refresh parcels')}
                    onClick={refresh}
                  >
                    <RefreshCw size={16} />
                  </button>
                </div>
                <div className="table-toolbar">
                  <div className="tabs" role="group" aria-label={t('Parcel view')}>
                    {(isOperations
                      ? [['all', 'All deliveries', Package]]
                      : [
                          ['all', 'All parcels', Package],
                          ['sent', 'Sent', Send],
                          ['received', 'Received', Inbox],
                        ]
                    ).map(([value, label, Icon]) => (
                      <button
                        className={tab === value || isOperations ? 'selected' : ''}
                        key={value}
                        aria-pressed={tab === value || isOperations}
                        onClick={() => setTab(value)}
                      >
                        <Icon size={14} />
                        {t(label)}
                      </button>
                    ))}
                  </div>
                  <label className="search-field">
                    <Search size={16} />
                    <input
                      aria-label={t('Search parcels')}
                      placeholder={t('Search your parcels…')}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                </div>
                <ParcelTable
                  shipments={visible}
                  operations={isOperations}
                  onOpen={(id) => navigate(`/parcels/${id}`)}
                />
                <div className="table-footer">
                  <span>
                    {t(
                      visible.length === 1
                        ? '{count} parcel · updated when you refresh'
                        : '{count} parcels · updated when you refresh',
                      { count: visible.length },
                    )}
                  </span>
                  <span>
                    <Clock3 size={12} /> {t('Hong Kong time')}
                  </span>
                </div>
              </section>
            </>
          )}
          <footer className="workspace-footer">
            <span>
              {t('Thoughtfully delivered.')} <b>thomas express.</b>
            </span>
            <span>{t('PHASE 01 · SYNTHETIC DEMO DATA')}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { t } = useLanguage();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/auth/me')
      .then(({ user: u }) => setUser(u))
      .catch((err) => {
        if (err.status !== 401) setError(err.message);
      })
      .finally(() => setLoading(false));
    const expire = () => {
      setUser(null);
      navigate('/');
    };
    window.addEventListener('session-expired', expire);
    return () => window.removeEventListener('session-expired', expire);
  }, []);
  if (loading) return <Busy text="Getting your workspace ready…" />;
  return user ? (
    <Workspace key={user.id} user={user} onLogout={() => setUser(null)} />
  ) : (
    <>
      {error && (
        <div className="error-banner" role="alert">
          {t(error)}
        </div>
      )}
      <Login
        onLogin={(u) => {
          setUser(u);
          setError('');
        }}
      />
    </>
  );
}
