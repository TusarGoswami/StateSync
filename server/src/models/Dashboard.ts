import mongoose, { Schema, Document, Types } from 'mongoose';

export type WidgetType = 'line' | 'bar' | 'kpi' | 'table';

export interface IWidgetLayout {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface IWidget {
  id: string;
  type: WidgetType;
  title: string;
  layout: IWidgetLayout;
  config: Record<string, unknown>;
}

export interface IDashboard extends Document {
  _id: Types.ObjectId;
  title: string;
  description: string;
  ownerId: Types.ObjectId;
  templateId: string;
  workflowStep: 'template' | 'widgets' | 'configure' | 'publish';
  widgets: IWidget[];
  published: boolean;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const WidgetLayoutSchema = new Schema<IWidgetLayout>(
  {
    i: { type: String, required: true },
    x: { type: Number, required: true },
    y: { type: Number, required: true },
    w: { type: Number, required: true },
    h: { type: Number, required: true },
  },
  { _id: false }
);

const WidgetSchema = new Schema<IWidget>(
  {
    id: { type: String, required: true },
    type: { type: String, enum: ['line', 'bar', 'kpi', 'table'], required: true },
    title: { type: String, required: true },
    layout: { type: WidgetLayoutSchema, required: true },
    config: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const DashboardSchema = new Schema<IDashboard>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    templateId: { type: String, default: 'sales-analytics' },
    workflowStep: {
      type: String,
      enum: ['template', 'widgets', 'configure', 'publish'],
      default: 'widgets',
    },
    widgets: { type: [WidgetSchema], default: [] },
    published: { type: Boolean, default: false },
    publishedAt: { type: Date },
  },
  { timestamps: true }
);

export const Dashboard = mongoose.model<IDashboard>('Dashboard', DashboardSchema);
