import mongoose, { Schema, Document } from 'mongoose';

export interface IYjsDoc extends Document {
  docName: string;
  state: Buffer;
  updatedAt: Date;
}

const YjsDocSchema = new Schema<IYjsDoc>(
  {
    docName: { type: String, required: true, unique: true, index: true },
    state: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const YjsDoc = mongoose.model<IYjsDoc>('YjsDoc', YjsDocSchema);
