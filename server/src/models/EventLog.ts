import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IEventLog extends Document {
  userId: Types.ObjectId;
  dashboardId: string;
  deviceId: string;
  deviceName: string;
  eventType: string;
  summary: string;
  lamportClock: number;
  stateSnapshot: {
    widgets: unknown[];
    workflowStep: string;
    draftCalculations: Record<string, unknown>;
  };
  createdAt: Date;
}

const EventLogSchema = new Schema<IEventLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dashboardId: { type: String, required: true, index: true },
    deviceId: { type: String, required: true },
    deviceName: { type: String, required: true },
    eventType: { type: String, required: true },
    summary: { type: String, required: true },
    lamportClock: { type: Number, required: true, default: 1 },
    stateSnapshot: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const EventLog = mongoose.model<IEventLog>('EventLog', EventLogSchema);
