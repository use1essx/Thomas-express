import { ArrowUpRight, LoaderCircle, Package, MapPin, ChevronRight } from 'lucide-react';
import { statuses, isComplete } from '../shared/catalog.js';

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Package size={24} strokeWidth={2} />
      </span>
      <span>
        thomas
        <span className="brand-light">
          express<span className="brand-dot">.</span>
        </span>
      </span>
    </div>
  );
}

export function Status({ status, detail = false }) {
  const tone = isComplete(status)
    ? 'green'
    : status === 'pending_collection'
      ? 'neutral'
      : status === 'ready_for_pickup'
        ? 'violet'
        : 'orange';
  return (
    <span className={`status status-${tone}`} data-testid={detail ? 'detail-status' : undefined}>
      <i aria-hidden="true" />
      {statuses[status]}
    </span>
  );
}

export function Busy({ text = 'Loading your parcels…' }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={24} />
      <span>{text}</span>
    </div>
  );
}

export function Field({ label, name, error, children, ...props }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children ?? (
        <input
          id={name}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          {...props}
        />
      )}
      {error && (
        <span className="field-error" id={`${name}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

export function ParcelTable({ shipments, onOpen, operations = false }) {
  if (!shipments.length)
    return (
      <div className="empty-state">
        <span className="empty-icon">
          <Package size={28} />
        </span>
        <h3>No parcels here yet.</h3>
        <p>Your next delivery story starts here.</p>
      </div>
    );
  return (
    <div className="parcel-list">
      <div className="parcel-table-head">
        <span>PARCEL / TRACKING</span>
        <span>ROUTE</span>
        <span>STATUS</span>
        <span>{operations ? 'COURIER' : 'DELIVERY'}</span>
        <span />
      </div>
      {shipments.map((s) => (
        <button
          className="parcel-row"
          key={s.id}
          onClick={() => onOpen(s.id)}
          aria-label={`View parcel ${s.trackingNumber}`}
        >
          <span className="parcel-identity">
            <span className="parcel-icon">
              <Package size={20} />
            </span>
            <span>
              <strong>{s.description}</strong>
              <small>{s.trackingNumber}</small>
            </span>
          </span>
          <span className="parcel-route">
            <span>
              {s.origin.name.split(' ').slice(0, -1).join(' ')} <ChevronRight size={12} />{' '}
              {s.destination.name.split(' ').slice(0, -1).join(' ')}
            </span>
            <small>
              <MapPin size={11} />
              {s.receiverName}
            </small>
          </span>
          <span>
            <Status status={s.status} />
          </span>
          <span className="parcel-method">
            {operations
              ? (s.courier ?? 'Unassigned')
              : s.mode === 'pickup'
                ? 'Pickup point'
                : 'Door to door'}
            <small>{s.weight} kg</small>
          </span>
          <ArrowUpRight size={18} className="row-arrow" />
        </button>
      ))}
    </div>
  );
}
