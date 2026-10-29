import { useState } from 'react';
import { ArrowLeft, ArrowRight, Home, MapPin, Package, Check } from 'lucide-react';
import { api, navigate } from './api.js';
import { Field } from './components.jsx';
import { useLanguage } from './Language.jsx';

export default function NewShipment({ user, contacts, points, locations, onCreated }) {
  const { t, placeName } = useLanguage();
  const [values, setValues] = useState({
    senderName: user.displayName,
    senderPhone: '',
    senderAddress: '',
    originId: 'kwun-tong',
    receiverId: '',
    receiverName: '',
    receiverPhone: '',
    receiverAddress: '',
    destinationId: 'central',
    pickupPointId: points[0]?.id ?? '',
    mode: 'doorstep',
    description: '',
    weight: '',
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key, value) => {
    setValues((v) => ({
      ...v,
      [key]: value,
      ...(key === 'receiverId'
        ? { receiverName: contacts.find((u) => u.id === value)?.displayName ?? '' }
        : {}),
    }));
    setErrors((e) => ({ ...e, [key]: null }));
  };
  const input = (key, label, props = {}) => (
    <Field
      key={key}
      name={key}
      label={label}
      value={values[key]}
      error={errors[key]}
      onChange={(e) => update(key, e.target.value)}
      required
      maxLength={180}
      {...props}
    />
  );
  const select = (key, label, options, placeholder) => (
    <Field name={key} label={label} error={errors[key]}>
      <select
        id={key}
        value={values[key]}
        onChange={(e) => update(key, e.target.value)}
        required
        aria-invalid={Boolean(errors[key])}
      >
        {placeholder && <option value="">{t(placeholder)}</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name ? placeName(o) : o.displayName}
          </option>
        ))}
      </select>
    </Field>
  );
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      const result = await api('/shipments', {
        method: 'POST',
        body: { ...values, weight: Number(values.weight) },
      });
      onCreated();
      navigate(`/parcels/${result.shipment.id}`);
    } catch (err) {
      setError(err.message);
      setErrors(err.fields ?? {});
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="back-link" onClick={() => navigate('/')}>
        <ArrowLeft size={16} /> {t('Back to parcels')}
      </button>
      <div className="page-heading">
        <div>
          <span className="section-kicker">{t('A NEW DELIVERY STORY')}</span>
          <h1>{t('Send something good.')}</h1>
          <p>{t('A few details, and your parcel is on its way.')}</p>
        </div>
        <span className="heading-icon">
          <Package size={27} />
        </span>
      </div>
      <form className="shipment-form" onSubmit={submit}>
        <section className="panel form-section">
          <div className="form-section-title">
            <span>01</span>
            <div>
              <h2>{t('From you')}</h2>
              <p>{t('Where should we collect the parcel?')}</p>
            </div>
          </div>
          <div className="form-grid">
            {input('senderName', 'Sender name', { autoComplete: 'name' })}
            {input('senderPhone', 'Sender phone', {
              inputMode: 'numeric',
              pattern: '[0-9]{8}',
              minLength: 8,
              maxLength: 8,
              placeholder: '8-digit demo number',
            })}
            {select('originId', 'Pickup district', locations)}
            {input('senderAddress', 'Pickup address', {
              placeholder: 'DEMO building, floor and street',
            })}
          </div>
        </section>
        <section className="panel form-section">
          <div className="form-section-title">
            <span>02</span>
            <div>
              <h2>{t('To someone')}</h2>
              <p>{t('Choose how your parcel meets its receiver.')}</p>
            </div>
          </div>
          <div className="delivery-choices">
            {[
              ['doorstep', Home, 'Door to door', 'Delivered to their address'],
              ['pickup', MapPin, 'Pickup point', 'Collected when they are ready'],
            ].map(([mode, Icon, title, subtitle]) => (
              <label
                className={`delivery-choice ${values.mode === mode ? 'selected' : ''}`}
                key={mode}
              >
                <input
                  type="radio"
                  name="delivery-mode"
                  value={mode}
                  checked={values.mode === mode}
                  onChange={() => update('mode', mode)}
                />
                <Icon size={22} />
                <span>
                  <strong>{t(title)}</strong>
                  <small>{t(subtitle)}</small>
                </span>
                <span className="choice-check">{values.mode === mode && <Check size={12} />}</span>
              </label>
            ))}
          </div>
          <div className="form-grid">
            {select('receiverId', 'Receiver account', contacts, 'Select a demo receiver')}
            {input('receiverName', 'Receiver name')}
            {input('receiverPhone', 'Receiver phone', {
              inputMode: 'numeric',
              pattern: '[0-9]{8}',
              minLength: 8,
              maxLength: 8,
            })}
            {values.mode === 'pickup'
              ? select('pickupPointId', 'Pickup point', points)
              : select('destinationId', 'Destination district', locations)}
            {values.mode === 'doorstep' && (
              <div className="span-two">
                {input('receiverAddress', 'Delivery address', {
                  placeholder: 'DEMO building, floor and street',
                })}
              </div>
            )}
          </div>
          {values.mode === 'pickup' && (
            <div className="address-note">
              <MapPin size={16} />
              {points.find((p) => p.id === values.pickupPointId)?.address}
            </div>
          )}
        </section>
        <section className="panel form-section">
          <div className="form-section-title">
            <span>03</span>
            <div>
              <h2>{t('The little details')}</h2>
              <p>{t('Tell us what is travelling.')}</p>
            </div>
          </div>
          <div className="form-grid">
            {input('description', 'Parcel description', {
              placeholder: 'For example, books or a small gift',
            })}
            {input('weight', 'Weight (kg)', {
              type: 'number',
              step: '0.01',
              min: '0.01',
              max: '30',
              placeholder: '0.00',
            })}
          </div>
        </section>
        {error && (
          <div className="error-banner" role="alert">
            {t(error)}
          </div>
        )}
        <div className="form-actions">
          <p>
            <Check size={15} /> {t('A unique tracking number is created automatically.')}
          </p>
          <button type="submit" className="button primary" disabled={busy}>
            {t(busy ? 'Creating shipment…' : 'Confirm shipment')}
            <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </>
  );
}
