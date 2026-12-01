import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { createHash, randomUUID } from 'node:crypto';
import { flows, isReady, locations, pickupPoints } from '../shared/catalog.js';
import { shipmentRequest } from '../shared/shipment-request.js';
import { codeHash, newReceipt, revealReceipt } from './security.js';
import { requireOperator } from './auth.js';
import { fail } from './errors.js';

const publicShipment = ({
  _id,
  receipt: _receipt,
  version: _version,
  creationRequest: _request,
  ...s
}) => ({
  id: _id.toString(),
  ...s,
});
const event = (req, status, kind = 'status', note = '') => ({
  status,
  kind,
  note,
  actorId: req.user.id,
  actorName: req.user.displayName,
  at: new Date(),
});
const idOf = (id) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) fail(404, 'Parcel not found.');
  return new ObjectId(id);
};

function text(body, key, label, min = 1, max = 180) {
  const value = body[key];
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max)
    fail(400, `${label} must contain ${min}–${max} characters.`, {
      [key]: `${label} is required (${min}–${max} characters).`,
    });
  return value.trim();
}

async function shipmentInput(body, db) {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    fail(400, 'Enter valid shipment details.');
  const data = {};
  for (const [key, label] of [
    ['senderName', 'Sender name'],
    ['receiverName', 'Receiver name'],
    ['description', 'Parcel description'],
    ['senderAddress', 'Pickup address'],
  ])
    data[key] = text(body, key, label);
  for (const key of ['senderPhone', 'receiverPhone']) {
    data[key] = text(body, key, key === 'senderPhone' ? 'Sender phone' : 'Receiver phone', 8, 8);
    if (!/^\d{8}$/.test(data[key]))
      fail(400, 'Use an eight-digit Hong Kong demo phone number.', {
        [key]: 'Enter eight digits.',
      });
  }
  if (
    typeof body.weight !== 'number' ||
    !Number.isFinite(body.weight) ||
    body.weight <= 0 ||
    body.weight > 30
  )
    fail(400, 'Parcel weight must be greater than 0 and at most 30 kg.', {
      weight: 'Enter a weight greater than 0 and at most 30 kg.',
    });
  data.weight = body.weight;
  const receiverId = text(body, 'receiverId', 'Receiver account', 1, 80);
  const receiver = await db
    .collection('users')
    .findOne({ _id: receiverId, isOperator: { $ne: true } });
  if (!receiver)
    fail(400, 'Select an existing demo receiver account.', {
      receiverId: 'Select a receiver account.',
    });
  data.receiverId = receiverId;
  data.origin = locations.find((l) => l.id === body.originId);
  if (!data.origin)
    fail(400, 'Select a pickup district.', { originId: 'Select a pickup district.' });
  if (!['doorstep', 'pickup'].includes(body.mode)) fail(400, 'Select a delivery method.');
  data.mode = body.mode;
  if (data.mode === 'pickup') {
    data.pickupPoint = pickupPoints.find((p) => p.id === body.pickupPointId);
    if (!data.pickupPoint)
      fail(400, 'Select a valid pickup point.', { pickupPointId: 'Select a pickup point.' });
    data.destination = locations.find((l) => l.id === data.pickupPoint.locationId);
    data.receiverAddress = data.pickupPoint.address;
  } else {
    data.destination = locations.find((l) => l.id === body.destinationId);
    if (!data.destination)
      fail(400, 'Select a destination district.', {
        destinationId: 'Select a destination district.',
      });
    data.receiverAddress = text(body, 'receiverAddress', 'Delivery address');
  }
  return data;
}

export function shipmentRoutes(db, secret) {
  const router = Router();
  const shipments = db.collection('shipments');
  const access = (req) =>
    req.user.isOperator ? {} : { $or: [{ senderId: req.user.id }, { receiverId: req.user.id }] };
  const get = async (req) => {
    const s = await shipments.findOne({ _id: idOf(req.params.id), ...access(req) });
    if (!s) fail(404, 'Parcel not found.');
    return s;
  };
  const atomicUpdate = async (s, change) => {
    const updated = await shipments.findOneAndUpdate(
      { _id: s._id, version: s.version },
      { ...change, $inc: { version: 1 } },
      { returnDocument: 'after' },
    );
    if (!updated) fail(409, 'This parcel changed. Refresh and try again.');
    return updated;
  };

  router.get('/operations/shipments', requireOperator, async (_req, res) => {
    const items = await shipments.find({}).sort({ createdAt: -1 }).toArray();
    res.json({ shipments: items.map(publicShipment) });
  });
  router.get('/shipments', async (req, res) => {
    const view = req.query.view ?? 'all';
    if (!['all', 'sent', 'received'].includes(view)) fail(400, 'Unknown parcel view.');
    const filter =
      view === 'all' ? access(req) : { [view === 'sent' ? 'senderId' : 'receiverId']: req.user.id };
    res.json({
      shipments: (await shipments.find(filter).sort({ createdAt: -1 }).toArray()).map(
        publicShipment,
      ),
    });
  });
  router.post('/shipments', async (req, res) => {
    const key = req.get('Idempotency-Key');
    if (key !== undefined && !/^[A-Za-z0-9._~-]{1,128}$/.test(key))
      fail(400, 'Use a valid shipment submission key.');
    const senderId = req.user.id;
    const match = key ? { senderId, 'creationRequest.key': key } : null;
    const fingerprint = key
      ? createHash('sha256')
          .update(JSON.stringify(shipmentRequest(req.body ?? {})))
          .digest('hex')
      : null;
    const respond = (shipment) => {
      if (match && shipment.creationRequest.fingerprint !== fingerprint)
        fail(409, 'This submission key was already used for different shipment details.');
      return res.status(201).json({ shipment: publicShipment(shipment) });
    };
    if (match) {
      const existing = await shipments.findOne(match);
      if (existing) return respond(existing);
    }
    const data = await shipmentInput(req.body, db);
    const status = 'pending_collection';
    const s = {
      ...data,
      _id: new ObjectId(),
      trackingNumber: `TE${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`,
      senderId,
      status,
      courier: null,
      createdAt: new Date(),
      completedAt: null,
      version: 0,
      events: [event(req, status, 'created', 'Shipment created')],
      ...(match ? { creationRequest: { key, fingerprint } } : {}),
    };
    try {
      await shipments.insertOne(s);
    } catch (err) {
      if (match && err.code === 11000) {
        const existing = await shipments.findOne(match);
        if (existing) return respond(existing);
      }
      throw err;
    }
    return respond(s);
  });
  router.get('/shipments/:id', async (req, res) =>
    res.json({ shipment: publicShipment(await get(req)) }),
  );
  router.patch('/shipments/:id/assignment', requireOperator, async (req, res) => {
    const s = await get(req);
    if (s.status !== 'pending_collection') fail(409, 'Assign a courier before collection.');
    const courier = text(req.body ?? {}, 'courier', 'Courier name', 2, 60);
    const updated = await atomicUpdate(s, {
      $set: { courier },
      $push: { events: event(req, s.status, 'assignment', `Assigned to ${courier}`) },
    });
    res.json({ shipment: publicShipment(updated) });
  });
  router.post('/shipments/:id/transition', requireOperator, async (req, res) => {
    const s = await get(req);
    const next = flows[s.mode][flows[s.mode].indexOf(s.status) + 1];
    if (!next || req.body?.status !== next || ['delivered', 'picked_up'].includes(next))
      fail(409, 'This status change is not allowed. Complete handover with the receiver code.');
    if (!s.courier) fail(409, 'Assign a courier before collecting the parcel.');
    const set = { status: next };
    if (isReady(next)) set.receipt = newReceipt(secret);
    const updated = await atomicUpdate(s, { $set: set, $push: { events: event(req, next) } });
    res.json({ shipment: publicShipment(updated) });
  });
  router.get('/shipments/:id/receipt', async (req, res) => {
    const s = await get(req);
    if (s.receiverId !== req.user.id) fail(403, 'Only the receiver can view this code.');
    if (
      !isReady(s.status) ||
      !s.receipt ||
      s.receipt.usedAt ||
      s.receipt.attempts >= 5 ||
      s.receipt.expiresAt <= new Date()
    )
      fail(409, 'No active code. If the parcel is ready, ask the operator to reissue it.');
    res
      .set('Cache-Control', 'no-store')
      .json({ code: revealReceipt(s.receipt, secret), expiresAt: s.receipt.expiresAt });
  });
  router.post('/shipments/:id/receipt/reissue', requireOperator, async (req, res) => {
    const s = await get(req);
    if (!isReady(s.status) || s.receipt?.usedAt)
      fail(409, 'Codes can only be reissued while a parcel is ready for handover.');
    const receipt = newReceipt(secret, s.receipt?.hash);
    const updated = await atomicUpdate(s, {
      $set: { receipt },
      $push: { events: event(req, s.status, 'code_reissued', 'Receipt code reissued') },
    });
    res.json({ shipment: publicShipment(updated) });
  });
  router.post('/shipments/:id/handover', requireOperator, async (req, res) => {
    const s = await get(req),
      receipt = s.receipt,
      now = new Date();
    if (
      !isReady(s.status) ||
      !receipt ||
      receipt.usedAt ||
      receipt.attempts >= 5 ||
      receipt.expiresAt <= now
    )
      fail(409, 'The receipt code is unavailable, expired or locked. Refresh or reissue it.');
    const code = req.body?.code;
    if (typeof code !== 'string' || !/^\d{6}$/.test(code))
      fail(400, 'Enter a six-digit receipt code.');
    const guard = {
      _id: s._id,
      status: s.status,
      'receipt.hash': receipt.hash,
      'receipt.attempts': { $lt: 5 },
      'receipt.expiresAt': { $gt: now },
      'receipt.usedAt': null,
    };
    if (codeHash(code, secret) !== receipt.hash) {
      await shipments.updateOne(guard, { $inc: { 'receipt.attempts': 1 } });
      fail(400, 'Incorrect receipt code. Five incorrect attempts lock this code.');
    }
    const status = s.mode === 'pickup' ? 'picked_up' : 'delivered';
    const updated = await shipments.findOneAndUpdate(
      guard,
      {
        $set: { status, completedAt: now, 'receipt.usedAt': now },
        $inc: { version: 1 },
        $push: { events: event(req, status, 'handover', 'Receipt code verified') },
      },
      { returnDocument: 'after' },
    );
    if (!updated)
      fail(409, 'This parcel changed or was already handed over. Refresh to see its status.');
    res.json({ shipment: publicShipment(updated) });
  });
  return router;
}
