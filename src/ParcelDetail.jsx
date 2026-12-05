import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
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
import JourneyMap from './JourneyMap.jsx';
import { useLanguage } from './Language.jsx';

const nextLabels = {
  collected: 'Mark as collected',
  out_for_delivery: 'Start delivery',
  to_pickup_point: 'Send to pickup point',
  ready_for_pickup: 'Mark ready for pickup',
};
const waitingMessages = {
  pending_collection: 'Wait for the courier to collect the parcel.',
  collected: 'Wait for the parcel to start its journey.',
  to_pickup_point: 'Wait until the parcel is ready for pickup.',
};

export default function ParcelDetail({ id, user, backRoute, initialShipment = null, onChanged }) {
  const { t, placeName, dateTime } = useLanguage();
  const [shipment, setShipment] = useState(initialShipment);
  const [createdTracking] = useState(initialShipment?.trackingNumber);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [courier, setCourier] = useState(initialShipment?.courier ?? '');
  const [code, setCode] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [receiptError, setReceiptError] = useState('');
  const [copyResult, setCopyResult] = useState('');
  const [requests] = useState(() => new AbortController());
  const { signal } = requests;
  useEffect(() => {
    api(`/shipments/${id}`, { signal })
      .then(({ shipment: s }) => {
        if (!signal.aborted) {
          setShipment(s);
          setCourier(s.courier ?? '');
        }
      })
      .catch((err) => {
        if (!signal.aborted) setError(err.message);
      });
    return () => requests.abort();
  }, [id, requests, signal]);
  useEffect(() => {
    if (!receipt) return;
    const timer = window.setTimeout(
      () => {
        setReceipt(null);
        setReceiptError('No active code. If the parcel is ready, ask the operator to reissue it.');
      },
      Math.max(0, Date.parse(receipt.expiresAt) - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [receipt]);

  async function refresh() {
    setBusy(true);
    setError('');
    setReceipt(null);
    setReceiptError('');
    setSuccess('');
    try {
      setShipment((await api(`/shipments/${id}`, { signal })).shipment);
      if (signal.aborted) return;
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
      const result = await api(`/shipments/${id}${path}`, { method, body, signal });
      if (signal.aborted) return;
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
    setReceiptError('');
    try {
      setReceipt(await api(`/shipments/${id}/receipt`, { signal }));
    } catch (err) {
      setReceiptError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function copyTracking() {
    try {
      await navigator.clipboard.writeText(shipment.trackingNumber);
      setCopyResult('copied');
    } catch {
      setCopyResult('failed');
    }
  }
  if (!shipment)
    return error ? (
      <div className="error-banner" role="alert">
        {t(error)}
        <button className="text-button" onClick={refresh} disabled={busy}>
          {t('Try again')}
        </button>
        <button className="text-button" onClick={() => navigate(backRoute)}>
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
  const ready = isReady(s.status);
  const canReveal = s.receiverId === user.id && ready;
  const method = t(s.mode === 'pickup' ? 'Pickup point' : 'Door to door');
  let nextAction = waitingMessages[s.status] ?? 'Handover complete.';
  if (ready && s.mode === 'pickup')
    nextAction = canReveal
      ? 'Show your code at the pickup point.'
      : 'Waiting for the receiver to collect the parcel.';
  if (ready && s.mode === 'doorstep')
    nextAction = canReveal
      ? 'Show your code to the courier.'
      : 'Waiting for the courier to hand over the parcel.';
  return (
    <div className="parcel-detail">
      <button className="back-link" onClick={() => navigate(backRoute)}>
        <ArrowLeft size={16} /> {t('Back to parcels')}
      </button>
      <div className="page-heading detail-heading">
        <div>
          <h1>{t('Parcel details')}</h1>
          <div className="tracking-actions">
            <p className="tracking-heading" data-testid="tracking-number">
              {s.trackingNumber}
            </p>
            <button
              className="button outline copy-tracking"
              aria-label={t('Copy tracking number')}
              onClick={copyTracking}
            >
              <Copy size={16} aria-hidden="true" /> <span>{t('Copy tracking number')}</span>
            </button>
          </div>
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
      <div className="detail-next">
        <span>{method}</span>
        <p>{t(nextAction)}</p>
      </div>
      <div role="status" className="copy-status">
        {copyResult === 'copied' && t('Tracking number copied.')}
      </div>
      {copyResult === 'failed' && (
        <div className="error-banner" role="alert">
          {t('Could not copy. Select and copy the tracking number.')}
        </div>
      )}
      {createdTracking && (
        <div className="success-banner" role="status">
          {t('Shipment created. Tracking number {tracking}.', { tracking: createdTracking })}
        </div>
      )}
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
      {canReveal && (
        <section className="receipt-panel" aria-labelledby="receipt-heading">
          <ShieldCheck size={25} aria-hidden="true" />
          <div>
            <h2 id="receipt-heading">
              {t(s.mode === 'pickup' ? 'Your pickup code' : 'Your delivery code')}
            </h2>
            {receipt ? (
              <div role="status">
                <div className="receipt-code" data-testid="receipt-code">
                  {receipt.code}
                </div>
                <small>
                  {t('Valid until {date} · Hong Kong time', { date: dateTime(receipt.expiresAt) })}
                </small>
              </div>
            ) : (
              <button className="button dark" onClick={reveal} disabled={busy}>
                <Eye size={16} aria-hidden="true" /> {t('Reveal code')}
              </button>
            )}
            {receiptError && (
              <p className="receipt-error" role="alert">
                {t(receiptError)}
              </p>
            )}
            <p>
              {t(
                'Codes expire 24 hours after issue. If yours expires or is locked, contact the demo operator with your tracking number to request a new code.',
              )}
            </p>
          </div>
        </section>
      )}
      <div className="detail-grid">
        <aside className="detail-aside">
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
              {ready && (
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
            <p className="time-note">{t('All times shown in Hong Kong time.')}</p>
          </section>
        </aside>
        <div className="detail-main">
          <section className="panel route-panel">
            <div className="panel-heading">
              <h2>{t('The journey')}</h2>
            </div>
            <JourneyMap origin={s.origin} destination={s.destination} />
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
        </div>
      </div>
    </div>
  );
}
