import { useEffect, useRef, useState } from 'react';
import { shipmentRequest } from '../shared/shipment-request.js';
import { api } from './api.js';

function defaults(user, metadata) {
  return {
    senderName: user.displayName,
    senderPhone: '',
    senderAddress: '',
    originId: 'kwun-tong',
    receiverId: '',
    receiverName: '',
    receiverPhone: '',
    receiverAddress: '',
    destinationId: 'central',
    pickupPointId: metadata?.points[0]?.id ?? '',
    mode: 'doorstep',
    description: '',
    weight: '',
  };
}

function validate(values) {
  const errors = {};
  const required = [
    'senderName',
    'senderAddress',
    'originId',
    'receiverId',
    'receiverName',
    'description',
  ];
  required.push(
    ...(values.mode === 'pickup' ? ['pickupPointId'] : ['destinationId', 'receiverAddress']),
  );
  for (const key of required) {
    if (!values[key].trim()) errors[key] = 'This field is required.';
  }
  for (const key of ['senderPhone', 'receiverPhone']) {
    if (!/^[0-9]{8}$/.test(values[key].trim())) errors[key] = 'Enter eight digits.';
  }
  const weight = Number(values.weight);
  if (!/^\+?(?:[0-9]+\.?[0-9]*|\.[0-9]+)$/.test(values.weight.trim()) || weight <= 0 || weight > 30)
    errors.weight = 'Enter a weight greater than 0 and at most 30 kg.';
  return errors;
}

export default function useShipmentDraft(user, metadata, onCreated) {
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const submission = useRef(null);
  const retryKeys = useRef(new Map());
  const initial = defaults(user, metadata);
  const values = draft ?? initial;
  const dirty = Object.keys(initial).some((key) => initial[key] !== values[key]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => () => submission.current?.abort(), []);

  function update(key, value) {
    setDraft((current) => ({
      ...(current ?? initial),
      [key]: value,
      ...(key === 'receiverId'
        ? {
            receiverName:
              metadata.contacts.find((contact) => contact.id === value)?.displayName ?? '',
          }
        : {}),
    }));
    setErrors((current) => ({
      ...current,
      [key]: undefined,
      ...(key === 'receiverId' ? { receiverName: undefined } : {}),
    }));
  }

  async function submit(event) {
    event.preventDefault();
    if (submission.current) return;
    const validation = validate(values);
    setError('');
    setErrors(validation);
    if (Object.keys(validation).length) {
      setAttempt((current) => current + 1);
      return;
    }

    const controller = new AbortController();
    submission.current = controller;
    setBusy(true);
    try {
      const body = shipmentRequest({ ...values, weight: Number(values.weight) });
      const payload = JSON.stringify(body);
      let key = retryKeys.current.get(payload);
      if (!key) {
        key = crypto.randomUUID();
        retryKeys.current.set(payload, key);
      }
      const result = await api('/shipments', {
        method: 'POST',
        headers: { 'Idempotency-Key': key },
        body,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      retryKeys.current.clear();
      setDraft(null);
      onCreated(result.shipment);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err.message);
      setErrors(err.fields ?? {});
      setAttempt((current) => current + 1);
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return { values, errors, error, attempt, busy, update, submit };
}
