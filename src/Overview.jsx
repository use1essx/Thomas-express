import {
  Check,
  ChevronRight,
  Clock3,
  Inbox,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  Send,
  Truck,
} from 'lucide-react';
import { isComplete } from '../shared/catalog.js';
import { navigate } from './api.js';
import { Busy, ParcelTable } from './components.jsx';
import { useLanguage } from './Language.jsx';
import { localizePlace } from './i18n.js';

const allView = { filter: 'all', query: '' };
const viewKey = 'thomas-express.overview';
const tabs = [
  ['all', 'All parcels', Package],
  ['sent', 'Sent', Send],
  ['received', 'Received', Inbox],
];

export function readOverviewView(accountId) {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(viewKey));
    if (
      value?.accountId === accountId &&
      ['all', 'sent', 'received', 'pickup'].includes(value.filter) &&
      typeof value.query === 'string'
    )
      return { filter: value.filter, query: value.query };
  } catch {
    /* The overview still works with in-memory preferences. */
  }
  return allView;
}

export function saveOverviewView(accountId, view) {
  try {
    if (view) window.sessionStorage.setItem(viewKey, JSON.stringify({ accountId, ...view }));
    else window.sessionStorage.removeItem(viewKey);
  } catch {
    /* The overview still works with in-memory preferences. */
  }
}

export default function Overview({ user, operations, list, view, onView, onRefresh, onOpen }) {
  const { t, dateTime } = useLanguage();
  const { shipments, updatedAt, busy, error } = list;
  const { filter, query } = view;
  const active = shipments.filter((parcel) => !isComplete(parcel.status));
  const awaitingMyPickup = (parcel) =>
    parcel.receiverId === user.id && parcel.status === 'ready_for_pickup';
  const needle = query.trim().toLowerCase();
  const visible = shipments.filter((parcel) => {
    const matchesRole =
      operations ||
      filter === 'all' ||
      (filter === 'pickup'
        ? awaitingMyPickup(parcel)
        : (filter === 'sent' ? parcel.senderId : parcel.receiverId) === user.id);
    return (
      matchesRole &&
      [
        parcel.trackingNumber,
        parcel.description,
        parcel.receiverName,
        parcel.origin.name,
        parcel.destination.name,
        localizePlace(parcel.origin, 'zh-HK'),
        localizePlace(parcel.destination, 'zh-HK'),
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    );
  });
  const create = () => navigate('/new');
  return (
    <div className={operations ? 'operations-overview' : 'customer-overview'}>
      <div className="page-heading overview-heading">
        <div>
          <h1>{t(operations ? 'Operations' : 'Your parcels')}</h1>
          {operations && <p>{t('Assign, collect and hand over. One clear step at a time.')}</p>}
        </div>
        <button className="button primary" onClick={create}>
          <Plus size={18} aria-hidden="true" /> {t('Create shipment')}
        </button>
      </div>
      {operations ? (
        <section className="stats-grid" aria-label={t('Parcel summary')}>
          {[
            [Package, shipments.length, 'All parcels', 'Your delivery stories', 'neutral'],
            [
              Truck,
              active.filter((parcel) => parcel.status !== 'pending_collection').length,
              'On the move',
              'A little closer to arrival',
              'orange',
            ],
            [
              MapPin,
              shipments.filter((parcel) => parcel.status === 'ready_for_pickup').length,
              'Ready for pickup',
              'Waiting at a nearby point',
              'violet',
            ],
            [
              Check,
              shipments.length - active.length,
              'Safely delivered',
              'Good things have arrived',
              'green',
            ],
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
      ) : (
        <section className="customer-summary" aria-label={t('Parcel summary')}>
          <div>
            <span>{t('Active sent')}</span>
            <strong>
              {updatedAt ? active.filter((parcel) => parcel.senderId === user.id).length : '—'}
            </strong>
          </div>
          <div>
            <span>{t('Active received')}</span>
            <strong>
              {updatedAt ? active.filter((parcel) => parcel.receiverId === user.id).length : '—'}
            </strong>
          </div>
          <button
            type="button"
            aria-pressed={filter === 'pickup'}
            onClick={() => onView({ ...view, filter: 'pickup' })}
          >
            <span>
              {t('Awaiting my pickup')} <ChevronRight size={14} aria-hidden="true" />
            </span>
            <strong>{updatedAt ? shipments.filter(awaitingMyPickup).length : '—'}</strong>
          </button>
        </section>
      )}
      <section className="panel shipments-panel">
        <div className="shipments-heading">
          <h2>{t(operations ? 'Delivery queue' : 'Parcel list')}</h2>
          <button
            className="icon-button"
            aria-label={t('Refresh parcels')}
            onClick={onRefresh}
            disabled={busy}
          >
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="table-toolbar">
          <div className="tabs" role="group" aria-label={t('Parcel view')}>
            {(operations ? [['all', 'All deliveries', Package]] : tabs).map(
              ([value, label, Icon]) => (
                <button
                  type="button"
                  className={filter === value ? 'selected' : ''}
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => onView({ ...view, filter: value })}
                >
                  <Icon size={16} aria-hidden="true" />
                  {t(label)}
                </button>
              ),
            )}
          </div>
          <label className="search-field">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label={t('Search parcels')}
              placeholder={t('Search your parcels…')}
              value={query}
              onChange={(event) => onView({ ...view, query: event.target.value })}
            />
          </label>
        </div>
        {error && (
          <div className="error-banner overview-error">
            <span role="alert">{t(error)}</span>
            <button className="text-button" onClick={onRefresh}>
              {t('Try again')}
            </button>
          </div>
        )}
        {busy && !updatedAt && <Busy />}
        {updatedAt && (
          <>
            {visible.length > 0 ? (
              <ParcelTable shipments={visible} operations={operations} onOpen={onOpen} />
            ) : (
              <div className="empty-state customer-empty">
                <h3>{t(shipments.length ? 'No matching parcels' : 'No parcels yet')}</h3>
                <p>
                  {t(
                    shipments.length
                      ? 'Try a different search or clear your filters.'
                      : 'Create a shipment to send your first parcel.',
                  )}
                </p>
                <button
                  className="button outline"
                  onClick={shipments.length ? () => onView(allView) : create}
                >
                  {t(shipments.length ? 'Clear search and filters' : 'Create shipment')}
                </button>
              </div>
            )}
            <div className="table-footer" role="status">
              <span>
                {busy
                  ? t('Refreshing parcels…')
                  : t(visible.length === 1 ? '{count} parcel' : '{count} parcels', {
                      count: visible.length,
                    })}
              </span>
              <span>
                <Clock3 size={14} aria-hidden="true" />
                <time dateTime={updatedAt}>
                  {t('Last updated {date} · Hong Kong time', { date: dateTime(updatedAt) })}
                </time>
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
