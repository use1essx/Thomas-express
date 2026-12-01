import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Home, MapPin, Check } from 'lucide-react';
import { navigate } from './api.js';
import { Field } from './components.jsx';
import { useLanguage } from './Language.jsx';

export default function NewShipment({ metadata, draft }) {
  const { t, placeName } = useLanguage();
  const { contacts, points, locations } = metadata;
  const { values, errors, error, attempt, busy, update, submit } = draft;
  const form = useRef(null);
  useEffect(() => {
    if (attempt) form.current.querySelector('[aria-invalid="true"], [data-submit-error]')?.focus();
  }, [attempt]);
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
    <Field name={key} label={label} error={errors[key]} required>
      <select id={key} value={values[key]} onChange={(e) => update(key, e.target.value)}>
        {placeholder && <option value="">{t(placeholder)}</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name ? placeName(o) : o.displayName}
          </option>
        ))}
      </select>
    </Field>
  );
  return (
    <div className="create-page">
      <button className="back-link" onClick={() => navigate('/')}>
        <ArrowLeft size={16} /> {t('Back to parcels')}
      </button>
      <div className="page-heading">
        <div>
          <h1>{t('Create shipment')}</h1>
          <p>{t('Fields marked with * are required.')}</p>
        </div>
      </div>
      <form className="shipment-form" ref={form} onSubmit={submit} noValidate>
        <fieldset className="shipment-fields" disabled={busy}>
          <section className="panel form-section">
            <div className="form-section-title">
              <div>
                <h2>{t('From you')}</h2>
                <p>{t('Where should we collect the parcel?')}</p>
              </div>
            </div>
            <div className="form-grid">
              {input('senderName', 'Sender name', { autoComplete: 'name' })}
              {input('senderPhone', 'Sender phone', {
                type: 'tel',
                inputMode: 'numeric',
                hint: 'Use an eight-digit Hong Kong demo phone number.',
              })}
              {select('originId', 'Pickup district', locations)}
              {input('senderAddress', 'Pickup address', {
                placeholder: 'DEMO building, floor and street',
              })}
            </div>
          </section>
          <section className="panel form-section">
            <div className="form-section-title">
              <div>
                <h2>{t('To someone')}</h2>
                <p>{t('Choose how your parcel meets its receiver.')}</p>
              </div>
            </div>
            <div className="delivery-choices" role="group" aria-label={t('Delivery method')}>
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
                  <span className="choice-check">
                    {values.mode === mode && <Check size={12} />}
                  </span>
                </label>
              ))}
            </div>
            <div className="form-grid">
              {select('receiverId', 'Receiver account', contacts, 'Select a demo receiver')}
              {input('receiverName', 'Receiver name')}
              {input('receiverPhone', 'Receiver phone', {
                type: 'tel',
                inputMode: 'numeric',
                hint: 'Use an eight-digit Hong Kong demo phone number.',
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
                inputMode: 'decimal',
                hint: 'Enter a weight greater than 0 and at most 30 kg.',
                placeholder: '0.00',
              })}
            </div>
          </section>
        </fieldset>
        {error && (
          <div className="error-banner" role="alert" tabIndex={-1} data-submit-error>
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
    </div>
  );
}
