import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  await mongoose.connect(uri);
  return mongoose;
}

export function databaseHealth() {
  const state = mongoose.connection.readyState;
  return {
    connected: state === 1,
    state: ['disconnected', 'connected', 'connecting', 'disconnecting'][state] ?? 'unknown',
  };
}
