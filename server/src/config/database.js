import mongoose from 'mongoose';
import { Change } from '../models/change.js';
import { Service } from '../models/service.js';

export async function connectDatabase(uri) {
  await mongoose.connect(uri);
  await Promise.all([Service.init(), Change.init()]);
  return mongoose;
}

export function databaseHealth() {
  const state = mongoose.connection.readyState;
  return {
    connected: state === 1,
    state: ['disconnected', 'connected', 'connecting', 'disconnecting'][state] ?? 'unknown',
  };
}
