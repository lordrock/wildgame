import { Schema, model } from 'mongoose';

const schema = new Schema({
  key: { type: String, required: true, unique: true },
  rotationIntervalSeconds: { type: Number, default: 60, min: 10, max: 3600 },
});

export const Setting = model('Setting', schema);
