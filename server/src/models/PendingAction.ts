import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPendingAction extends Document {
  idempotencyKey: string;
  userId: Types.ObjectId;
  dashboardId: string;
  deviceId: string;
  actionType: 'publish' | 'save' | 'update_role';
  payload: Record<string, unknown>;
  status: 'pending' | 'completed' | 'failed';
  result?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const PendingActionSchema = new Schema<IPendingAction>(
  {
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dashboardId: { type: String, required: true },
    deviceId: { type: String, required: true },
    actionType: { type: String, enum: ['publish', 'save', 'update_role'], required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    result: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const PendingAction = mongoose.model<IPendingAction>('PendingAction', PendingActionSchema);
