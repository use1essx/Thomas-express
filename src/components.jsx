import { cloneElement } from 'react';
import { ArrowUpRight, LoaderCircle, Package, MapPin, ChevronRight } from 'lucide-react';
import { statuses, isComplete } from '../shared/catalog.js';
import { useLanguage } from './Language.jsx';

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
  const { t } = useLanguage();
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
      {t(statuses[status])}
    </span>
  );
}

export function Busy({ text = 'Loading your parcels…' }) {
  const { t } = useLanguage();
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={24} />
      <span>{t(text)}</span>
    </div>
  );
}

export function Field({ label, name, error, hint, required, children, ...props }) {
  const { t } = useLanguage();
  const showHint = hint && hint !== error;
  const fieldProps = {
    id: name,
    name,
    required,
    'aria-invalid': Boolean(error),
    'aria-describedby':
      [showHint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined,
  };
  return (
    <div className="field">
      <label htmlFor={name}>{t(label)}</label>
      {children ? (
        cloneElement(children, fieldProps)
      ) : (
        <input
          {...props}
          {...fieldProps}
          placeholder={props.placeholder ? t(props.placeholder) : undefined}
        />
      )}
      {showHint && (
        <span className="field-hint" id={`${name}-hint`}>
          {t(hint)}
        </span>
      )}
      {error && (
        <span className="field-error" id={`${name}-error`}>
          {t(error)}
        </span>
      )}
    </div>
  );
}

export function ParcelTable({ shipments, onOpen, operations = false }) {
  const { t, placeName } = useLanguage();
  return (
    <div className="parcel-list">
      <div className="parcel-table-head">
        <span>{t('PARCEL / TRACKING')}</span>
        <span>{t('ROUTE')}</span>
        <span>{t('STATUS')}</span>
        <span>{t(operations ? 'COURIER' : 'DELIVERY')}</span>
        <span />
      </div>
      {shipments.map((s) => (
        <button
          className="parcel-row"
          key={s.id}
          data-parcel-id={s.id}
          onClick={() => onOpen(s.id)}
          aria-describedby={`description-${s.id} status-${s.id}`}
          aria-label={t('View parcel {tracking}', { tracking: s.trackingNumber })}
        >
          <span className="parcel-identity">
            <span className="parcel-icon">
              <Package size={20} />
            </span>
            <span>
              <strong id={`description-${s.id}`}>{s.description}</strong>
              <small>{s.trackingNumber}</small>
            </span>
          </span>
          <span className="parcel-route">
            <span>
              {placeName(s.origin)} <ChevronRight size={12} /> {placeName(s.destination)}
            </span>
            <small>
              <MapPin size={11} />
              {s.receiverName}
            </small>
          </span>
          <span className="parcel-status" id={`status-${s.id}`}>
            <Status status={s.status} />
          </span>
          <span className="parcel-method">
            {operations
              ? (s.courier ?? t('Unassigned'))
              : s.mode === 'pickup'
                ? t('Pickup point')
                : t('Door to door')}
            <small>
              {s.weight} {t('kg')}
            </small>
          </span>
          <ArrowUpRight size={18} className="row-arrow" />
        </button>
      ))}
    </div>
  );
}
