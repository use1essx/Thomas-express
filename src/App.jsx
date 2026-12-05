import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LayoutDashboard, LogOut, Send, Truck } from 'lucide-react';
import { api, navigate } from './api.js';
import { Brand, Busy } from './components.jsx';
import Login from './Login.jsx';
import NewShipment from './NewShipment.jsx';
import Overview, { readOverviewView, saveOverviewView } from './Overview.jsx';
import ParcelDetail from './ParcelDetail.jsx';
import useShipmentDraft from './useShipmentDraft.js';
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
  const isOperations = route === '/operations' && user.isOperator;
  const listRoute = isOperations ? '/operations' : '/';
  const detailId = route.match(/^\/parcels\/([a-f0-9]{24})$/i)?.[1];
  const [list, setList] = useState({ shipments: [], updatedAt: null, error: '', busy: true });
  const [view, setView] = useState(() => readOverviewView(user.id));
  const [operationsView, setOperationsView] = useState({ filter: 'all', query: '' });
  const [metadata, setMetadata] = useState(null);
  const [metadataError, setMetadataError] = useState('');
  const [metadataRevision, setMetadataRevision] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [created, setCreated] = useState(null);
  const returnPositions = useRef(new Map());
  const previousDetail = useRef(null);
  const detailBackRoute =
    returnPositions.current.get(detailId)?.route ?? (user.isOperator ? '/operations' : '/');
  const operationsActive = isOperations || (detailId && detailBackRoute === '/operations');
  const overviewActive = route !== '/new' && !operationsActive;
  const refresh = () => {
    setList((current) => ({ ...current, error: '', busy: true }));
    setRevision((current) => current + 1);
  };

  const draft = useShipmentDraft(user, metadata, (shipment) => {
    setCreated(shipment);
    refresh();
    navigate(`/parcels/${shipment.id}`);
  });
  useEffect(() => {
    if (created && created.id === detailId) setCreated(null);
  }, [created, detailId]);

  useEffect(() => {
    const controller = new AbortController();
    api(user.isOperator ? '/operations/shipments' : '/shipments', { signal: controller.signal })
      .then(({ shipments }) => {
        if (!controller.signal.aborted)
          setList({ shipments, updatedAt: new Date().toISOString(), error: '', busy: false });
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setList((current) => ({ ...current, error: err.message, busy: false }));
      });
    return () => controller.abort();
  }, [user.isOperator, revision]);

  const needsMetadata = route === '/new' && !metadata;
  useEffect(() => {
    if (!needsMetadata) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setMetadataError('');
    Promise.all([api('/contacts', options), api('/pickup-points', options)])
      .then(([{ contacts }, places]) => {
        if (!controller.signal.aborted) setMetadata({ contacts, ...places });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setMetadataError(err.message);
      });
    return () => controller.abort();
  }, [needsMetadata, metadataRevision]);

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  useLayoutEffect(() => {
    const exitedDetail = previousDetail.current;
    previousDetail.current = detailId;
    const position = returnPositions.current.get(exitedDetail);
    if (!position || detailId || route === '/new' || position.route !== listRoute) return;
    const row = document.querySelector(`[data-parcel-id="${exitedDetail}"]`);
    window.scrollTo(
      0,
      row ? window.scrollY + row.getBoundingClientRect().top - position.offset : position.scrollY,
    );
    row?.focus({ preventScroll: true });
  }, [route, listRoute, detailId]);

  function openParcel(id) {
    const row = document.querySelector(`[data-parcel-id="${id}"]`);
    returnPositions.current.set(id, {
      route: listRoute,
      offset: row?.getBoundingClientRect().top ?? 0,
      scrollY: window.scrollY,
    });
    navigate(`/parcels/${id}`);
  }

  function updateView(next) {
    if (isOperations) {
      setOperationsView(next);
    } else {
      setView(next);
      saveOverviewView(user.id, next);
    }
  }

  async function signOut() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await api('/auth/logout', { method: 'POST', body: {} });
      onLogout();
    } catch (err) {
      setLogoutError(err.message);
      setLoggingOut(false);
    }
  }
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
            className={overviewActive ? 'active' : ''}
            aria-current={overviewActive ? 'location' : undefined}
            onClick={() => navigate('/')}
          >
            <LayoutDashboard size={19} /> {t('Overview')}
            <span className="nav-active-dot" />
          </button>
          <button
            className={route === '/new' ? 'active' : ''}
            aria-current={route === '/new' ? 'page' : undefined}
            onClick={() => navigate('/new')}
          >
            <Send size={19} /> {t('Create shipment')}
          </button>
          {user.isOperator && (
            <button
              className={operationsActive ? 'active' : ''}
              aria-current={operationsActive ? 'location' : undefined}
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
          <span className="avatar" title={user.displayName}>
            {user.displayName[0]}
          </span>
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
                detailId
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
          {logoutError && (
            <div className="error-banner">
              <span role="alert">{t(logoutError)}</span>
              <button className="text-button" onClick={signOut} disabled={loggingOut}>
                {t('Try again')}
              </button>
            </div>
          )}
          {route === '/new' ? (
            metadata ? (
              <NewShipment metadata={metadata} draft={draft} />
            ) : metadataError ? (
              <div className="error-banner">
                <span role="alert">{t(metadataError)}</span>
                <button
                  className="text-button"
                  onClick={() => setMetadataRevision((current) => current + 1)}
                >
                  {t('Try again')}
                </button>
              </div>
            ) : (
              <Busy />
            )
          ) : detailId ? (
            <ParcelDetail
              key={detailId}
              id={detailId}
              user={user}
              backRoute={detailBackRoute}
              initialShipment={created?.id === detailId ? created : null}
              onChanged={refresh}
            />
          ) : (
            <Overview
              user={user}
              operations={isOperations}
              list={list}
              view={isOperations ? operationsView : view}
              onView={updateView}
              onRefresh={refresh}
              onOpen={openParcel}
            />
          )}
          <footer className="workspace-footer">{t('PHASE 01 · SYNTHETIC DEMO DATA')}</footer>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { t } = useLanguage();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function endSession() {
    saveOverviewView();
    setSession(null);
    navigate('/');
  }

  useEffect(() => {
    api('/auth/me')
      .then(setSession)
      .catch((err) => {
        if (err.status === 401) saveOverviewView();
        else setError(err.message);
      })
      .finally(() => setLoading(false));
    window.addEventListener('session-expired', endSession);
    return () => window.removeEventListener('session-expired', endSession);
  }, []);

  useEffect(() => {
    if (!session) return;
    const expiresAt = Date.parse(session.expiresAt);
    if (!Number.isFinite(expiresAt)) return;
    function expireWhenDue() {
      if (Date.now() >= expiresAt) endSession();
    }
    const timer = window.setTimeout(expireWhenDue, Math.max(0, expiresAt - Date.now()));
    window.addEventListener('focus', expireWhenDue);
    document.addEventListener('visibilitychange', expireWhenDue);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', expireWhenDue);
      document.removeEventListener('visibilitychange', expireWhenDue);
    };
  }, [session]);

  if (loading) return <Busy text="Getting your workspace ready…" />;
  return session ? (
    <Workspace key={session.user.id} user={session.user} onLogout={endSession} />
  ) : (
    <>
      {error && (
        <div className="error-banner" role="alert">
          {t(error)}
        </div>
      )}
      <Login
        onLogin={(next) => {
          setSession(next);
          setError('');
        }}
      />
    </>
  );
}
