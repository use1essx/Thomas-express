import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { flows, isComplete, isReady, statuses } from '../shared/catalog.js';
import { api, navigate } from './api.js';
import { Busy, Field, Status } from './components.jsx';
import RouteMap from './RouteMap.jsx';
import { useLanguage } from './Language.jsx';

const nextLabels = {
  collected: 'Mark as collected',
  out_for_delivery: 'Start delivery',
  to_pickup_point: 'Send to pickup point',
  ready_for_pickup: 'Mark ready for pickup',
};

export default function ParcelDetail({ id, user, onChanged }) {
  const { t, placeName, dateTime } = useLanguage();
  const [shipment, setShipment] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [courier, setCourier] = useState('');
  const [code, setCode] = useState('');
  const [receipt, setReceipt] = useState(null);
  useEffect(() => {
    let active = true;
    setShipment(null);
    setReceipt(null);
    setError('');
    setSuccess('');
    api(`/shipments/${id}`)
      .then(({ shipment: s }) => {
        if (active) {
          setShipment(s);
          setCourier(s.courier ?? '');
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function refresh() {
    setBusy(true);
    setError('');
    setReceipt(null);
    setSuccess('');
    try {
      setShipment((await api(`/shipments/${id}`)).shipment);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function action(path, body, method = 'POST') {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const result = await api(`/shipments/${id}${path}`, { method, body });
      setShipment(result.shipment);
      setReceipt(null);
      setCode('');
      setSuccess('Parcel updated. Every step is recorded.');
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function reveal() {
    setBusy(true);
    setError('');
    try {
      setReceipt(await api(`/shipments/${id}/receipt`));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (!shipment)
    return error ? (
      <div className="error-banner" role="alert">
        {t(error)}
        <button className="text-button" onClick={() => navigate('/')}>
          {t('Back to parcels')}
        </button>
      </div>
    ) : (
      <Busy />
    );
  const s = shipment,
    route = flows[s.mode],
    step = route.indexOf(s.status),
    next = route[step + 1];
  return (
    <>
      <button className="back-link" onClick={() => navigate(user.isOperator ? '/operations' : '/')}>
        <ArrowLeft size={16} /> {t('Back to parcels')}
      </button>
      <div className="page-heading detail-heading">
        <div>
          <span className="section-kicker">{t('EVERY STEP, IN SIGHT')}</span>
          <h1>{t('Parcel details')}</h1>
          <p className="tracking-heading" data-testid="tracking-number">
            {s.trackingNumber}
          </p>
        </div>
        <div className="detail-heading-actions">
          <Status status={s.status} detail />
          <button
            className="icon-button"
            onClick={refresh}
            disabled={busy}
            aria-label={t('Refresh parcel')}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
      {error && (
        <div className="error-banner" role="alert">
          {t(error)}
        </div>
      )}
      {success && (
        <div className="success-banner" role="status">
          {t(success)}
        </div>
      )}
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel route-panel">
            <div className="panel-heading">
              <h2>{t('The journey')}</h2>
              <span className="subtle-tag">
                {t(s.mode === 'pickup' ? 'PICKUP POINT' : 'DOOR TO DOOR')}
              </span>
            </div>
            <RouteMap shipment={s} />
            <div className="journey-stops">
              <div>
                <span className="stop-dot origin-dot" />
                <span>
                  <small>{t('FROM')}</small>
                  <strong>{placeName(s.origin)}</strong>
                  <span>{s.senderAddress}</span>
                </span>
              </div>
              <ArrowRight size={18} />
              <div>
                <span className="stop-dot destination-dot" />
                <span>
                  <small>{t('TO')}</small>
                  <strong>{placeName(s.pickupPoint ?? s.destination)}</strong>
                  <span>{s.receiverAddress}</span>
                </span>
              </div>
            </div>
          </section>
          <section className="panel parcel-info">
            <div className="panel-heading">
              <h2>{t('A little about this parcel')}</h2>
              <Package size={19} />
            </div>
            <div className="info-grid">
              <div>
                <small>{t('CONTENTS')}</small>
                <strong>{s.description}</strong>
              </div>
              <div>
                <small>{t('WEIGHT')}</small>
                <strong>
                  {s.weight} {t('kg')}
                </strong>
              </div>
              <div>
                <small>{t('SENDER')}</small>
                <strong>{s.senderName}</strong>
                <span>{s.senderPhone}</span>
              </div>
              <div>
                <small>{t('RECEIVER')}</small>
                <strong>{s.receiverName}</strong>
                <span>{s.receiverPhone}</span>
              </div>
              <div>
                <small>{t('CREATED')}</small>
                <strong>{dateTime(s.createdAt)}</strong>
              </div>
              <div>
                <small>{t('COURIER')}</small>
                <strong>{s.courier ?? t('Awaiting assignment')}</strong>
              </div>
            </div>
          </section>
          {s.receiverId === user.id && isReady(s.status) && (
            <section className="receipt-panel">
              <ShieldCheck size={27} />
              <div>
                <span className="section-kicker">{t('A SAFE HANDOVER')}</span>
                <h2>{t(s.mode === 'pickup' ? 'Your pickup code' : 'Your delivery code')}</h2>
                <p>{t('Share this code with the person handing over your parcel.')}</p>
                {receipt ? (
                  <>
                    <div className="receipt-code" data-testid="receipt-code">
                      {receipt.code}
                    </div>
                    <small>
                      {t('Valid until {date} · Hong Kong time', {
                        date: dateTime(receipt.expiresAt),
                      })}
                    </small>
                  </>
                ) : (
                  <button className="button dark" onClick={reveal} disabled={busy}>
                    <Eye size={16} /> {t('Reveal code')}
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
        <aside className="detail-aside">
          <section className="panel timeline-panel">
            <div className="panel-heading">
              <h2>{t('Delivery timeline')}</h2>
              <span className="live-dot" />
            </div>
            <ol className="timeline">
              {s.events.map((event, index) => (
                <li
                  key={`${event.at}-${index}`}
                  className={index === s.events.length - 1 ? 'current' : ''}
                >
                  <span className="timeline-marker">
                    {index === s.events.length - 1 ? <MapPin size={12} /> : <Check size={11} />}
                  </span>
                  <div>
                    <strong>
                      {event.kind === 'assignment'
                        ? event.note.startsWith('Assigned to ')
                          ? t('Assigned to {courier}', {
                              courier: event.note.slice('Assigned to '.length),
                            })
                          : event.note
                        : event.kind === 'code_reissued'
                          ? t('Receipt code reissued')
                          : t(statuses[event.status])}
                    </strong>
                    <span>{dateTime(event.at)}</span>
                    <small>{event.actorName}</small>
                  </div>
                </li>
              ))}
            </ol>
            {!isComplete(s.status) && (
              <div className="timeline-next">
                <span className="timeline-next-dot" />
                <span>
                  {t('Up next')}
                  <br />
                  <strong>{t(statuses[next])}</strong>
                </span>
              </div>
            )}
            <p className="time-note">{t('All times shown in Hong Kong time.')}</p>
          </section>
          {user.isOperator && (
            <section className="panel operation-panel">
              <div className="panel-heading">
                <h2>{t('Parcel desk')}</h2>
                <Truck size={19} />
              </div>
              <p className="muted">{t('Record the next step in this delivery.')}</p>
              {s.status === 'pending_collection' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    action('/assignment', { courier }, 'PATCH');
                  }}
                >
                  <Field
                    name="courier"
                    label="Courier name"
                    value={courier}
                    minLength={2}
                    maxLength={60}
                    required
                    onChange={(e) => setCourier(e.target.value)}
                    placeholder="Demo Courier A"
                  />
                  <button className="button outline full-width" disabled={busy}>
                    {t('Assign courier')}
                  </button>
                </form>
              )}
              {nextLabels[next] && (
                <button
                  className="button primary full-width"
                  disabled={busy || !s.courier}
                  onClick={() => action('/transition', { status: next })}
                >
                  {t(nextLabels[next])}
                  <ArrowRight size={16} />
                </button>
              )}
              {isReady(s.status) && (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      action('/handover', { code });
                    }}
                  >
                    <Field
                      name="receipt-input"
                      label="Receipt code"
                      value={code}
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      minLength={6}
                      maxLength={6}
                      required
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="6 digits from receiver"
                    />
                    <button className="button primary full-width" disabled={busy}>
                      {t('Confirm handover')}
                      <Check size={16} />
                    </button>
                  </form>
                  <button
                    className="text-button reissue-button"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          t('Reissue the receipt code? The previous code will stop working.'),
                        )
                      )
                        action('/receipt/reissue', {});
                    }}
                  >
                    {t('Reissue receipt code')}
                  </button>
                  <small className="muted">
                    {t('24-hour validity · locks after 5 wrong attempts')}
                  </small>
                </>
              )}
              {isComplete(s.status) && (
                <div className="complete-note">
                  <ShieldCheck size={22} />
                  <strong>{t('Safely handed over.')}</strong>
                  <span>{dateTime(s.completedAt)}</span>
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
