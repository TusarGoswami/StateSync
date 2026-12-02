import mongoose, { Schema, Document, Types } from 'mongoose';

export type UserRole = 'owner' | 'editor' | 'viewer';

export interface IDevice {
  deviceId: string;
  name: string;
  lastSeen: Date;
  userAgent?: string;
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  devices: IDevice[];
  createdAt: Date;
  updatedAt: Date;
}

const DeviceSchema = new Schema<IDevice>(
  {
    deviceId: { type: String, required: true },
    name: { type: String, required: true },
    lastSeen: { type: Date, default: Date.now },
    userAgent: { type: String },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['owner', 'editor', 'viewer'], default: 'owner' },
    devices: { type: [DeviceSchema], default: [] },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);
