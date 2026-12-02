import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IHandoffToken extends Document {
  code: string;
  userId: Types.ObjectId;
  dashboardId: string;
  sourceDeviceName: string;
  snapshot: Record<string, unknown>;
  expiresAt: Date;
}

const HandoffTokenSchema = new Schema<IHandoffToken>({
  code: { type: String, required: true, unique: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  dashboardId: { type: String, required: true },
  sourceDeviceName: { type: String, required: true },
  snapshot: { type: Schema.Types.Mixed, required: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

export const HandoffToken = mongoose.model<IHandoffToken>('HandoffToken', HandoffTokenSchema);
