import { MongoClient } from 'mongodb';

export async function connectDatabase(
  uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017',
  name = process.env.MONGODB_DATABASE ?? 'thomas_express',
) {
  // Journal acknowledged writes: Windows process termination is not a graceful SIGINT.
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    writeConcern: { w: 1, j: true },
  });
  try {
    await client.connect();
    const db = client.db(name);
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    await db.collection('shipments').createIndex({ trackingNumber: 1 }, { unique: true });
    await db.collection('shipments').createIndex({ senderId: 1, createdAt: -1 });
    await db.collection('shipments').createIndex({ receiverId: 1, createdAt: -1 });
    await db.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    return { client, db };
  } catch (err) {
    await client.close();
    throw err;
  }
}
