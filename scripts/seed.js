import { pathToFileURL } from 'node:url';
import { ObjectId } from 'mongodb';
import { hashPassword, newReceipt } from '../server/security.js';
import { connectDatabase } from '../server/database.js';
import { loadSecret } from '../server/config.js';
import { locations, pickupPoints, flows } from '../shared/catalog.js';

// Synthetic demonstration credentials only. Never use these accounts for real data.
export const demoPassword = 'ParcelDemo!24';
export async function seedDatabase(db, secret) {
  for (const [id, displayName] of [
    ['alice', 'Alice Chan'],
    ['bob', 'Bob Wong'],
    ['charlie', 'Charlie Lee'],
    ['operator', 'Parcel desk'],
  ]) {
    await db.collection('users').updateOne(
      { _id: id },
      {
        $setOnInsert: {
          username: id,
          displayName,
          passwordHash: await hashPassword(demoPassword),
          isOperator: id === 'operator',
        },
      },
      { upsert: true },
    );
  }
  const demos = [
    {
      key: 'TEDEMO000001',
      mode: 'doorstep',
      senderId: 'alice',
      receiverId: 'bob',
      origin: 'kwun-tong',
      destination: 'central',
      status: 'out_for_delivery',
      description: 'Books & a handwritten note',
      weight: 1.2,
    },
    {
      key: 'TEDEMO000002',
      mode: 'pickup',
      senderId: 'bob',
      receiverId: 'alice',
      origin: 'central',
      destination: 'sha-tin',
      point: 'sha-tin-point',
      status: 'ready_for_pickup',
      description: 'A little birthday surprise',
      weight: 0.8,
    },
    {
      key: 'TEDEMO000003',
      mode: 'doorstep',
      senderId: 'alice',
      receiverId: 'charlie',
      origin: 'mong-kok',
      destination: 'tsuen-wan',
      status: 'pending_collection',
      description: 'Weekend essentials',
      weight: 2.4,
    },
    {
      key: 'TEDEMO000004',
      mode: 'pickup',
      senderId: 'alice',
      receiverId: 'bob',
      origin: 'kwun-tong',
      destination: 'mong-kok',
      point: 'mong-kok-point',
      status: 'picked_up',
      description: 'Design samples',
      weight: 0.5,
    },
  ];
  for (const [index, demo] of demos.entries()) {
    if (await db.collection('shipments').findOne({ trackingNumber: demo.key })) continue;
    const createdAt = new Date(Date.now() - (index + 1) * 3_600_000);
    const route = flows[demo.mode];
    const stages = route.slice(0, route.indexOf(demo.status) + 1);
    const point = pickupPoints.find((p) => p.id === demo.point);
    const terminal = demo.status === 'picked_up';
    const receipt = stages.length >= route.length - 1 ? newReceipt(secret) : undefined;
    const completedAt = terminal
      ? new Date(createdAt.getTime() + (stages.length - 1) * 600_000)
      : null;
    if (terminal) receipt.usedAt = completedAt;
    await db.collection('shipments').insertOne({
      _id: new ObjectId(),
      trackingNumber: demo.key,
      mode: demo.mode,
      senderId: demo.senderId,
      receiverId: demo.receiverId,
      senderName: demo.senderId === 'alice' ? 'Alice Chan' : 'Bob Wong',
      senderPhone: '20000001',
      receiverName:
        demo.receiverId === 'alice'
          ? 'Alice Chan'
          : demo.receiverId === 'bob'
            ? 'Bob Wong'
            : 'Charlie Lee',
      receiverPhone: '20000002',
      senderAddress: `DEMO 10 Prototype Lane, ${demo.origin}`,
      receiverAddress: point?.address ?? `DEMO 20 Prototype Lane, ${demo.destination}`,
      origin: locations.find((l) => l.id === demo.origin),
      destination: locations.find((l) => l.id === demo.destination),
      ...(point ? { pickupPoint: point } : {}),
      description: demo.description,
      weight: demo.weight,
      status: demo.status,
      courier: stages.length > 1 ? 'Demo Courier A' : null,
      createdAt,
      completedAt,
      version: 0,
      ...(receipt ? { receipt } : {}),
      events: stages
        .map((status, step) => ({
          status,
          kind:
            step === 0 ? 'created' : terminal && step === stages.length - 1 ? 'handover' : 'status',
          note: 'Synthetic demonstration event',
          actorId: step === 0 ? demo.senderId : 'operator',
          actorName: step === 0 ? demo.senderId : 'Parcel desk',
          at: new Date(createdAt.getTime() + step * 600_000),
        }))
        .flatMap((e, step) =>
          step === 1
            ? [
                {
                  status: 'pending_collection',
                  kind: 'assignment',
                  note: 'Assigned to Demo Courier A',
                  actorId: 'operator',
                  actorName: 'Parcel desk',
                  at: new Date(createdAt.getTime() + 300_000),
                },
                e,
              ]
            : [e],
        ),
    });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let client;
  try {
    const secret = await loadSecret();
    const connection = await connectDatabase();
    client = connection.client;
    await seedDatabase(connection.db, secret);
    console.log('Synthetic demo data ready. Existing records are preserved.');
    console.log(`Demo usernames: alice, bob, charlie, operator\nDemo password: ${demoPassword}`);
  } catch (err) {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await client?.close();
  }
}
