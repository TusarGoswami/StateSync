import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISnapshotData {
  route: string;
  scrollOffset: { x: number; y: number };
  openPanels: { palette: boolean; inspector: boolean; xray: boolean };
  zoom: number;
  selectedWidgetIds: string[];
  workflowStep: 'template' | 'widgets' | 'configure' | 'publish';
  workflowSnapshot: Record<string, unknown>;
  draftCalculations: {
    targetMarginPct: number;
    taxRatePct: number;
    notes: string;
  };
  role: 'owner' | 'editor' | 'viewer';
  unsavedCount: number;
}

export interface ISessionSnapshot extends Document {
  userId: Types.ObjectId;
  dashboardId: string;
  deviceId: string;
  deviceName: string;
  version: number;
  lamportClock: number;
  snapshot: ISnapshotData;
  updatedAt: Date;
}

const SessionSnapshotSchema = new Schema<ISessionSnapshot>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dashboardId: { type: String, required: true, index: true },
    deviceId: { type: String, required: true },
    deviceName: { type: String, required: true },
    version: { type: Number, required: true, default: 1 },
    lamportClock: { type: Number, required: true, default: 1 },
    snapshot: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

SessionSnapshotSchema.index({ userId: 1, dashboardId: 1, deviceId: 1 }, { unique: true });

export const SessionSnapshot = mongoose.model<ISessionSnapshot>(
  'SessionSnapshot',
  SessionSnapshotSchema
);
