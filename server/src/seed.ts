import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';
import { Dashboard } from './models/Dashboard.js';

export async function ensureSeedData(): Promise<void> {
  const existingDemo = await User.findOne({ email: 'demo@statesync.dev' });
  if (existingDemo) {
    return;
  }

  const passwordHash = await bcrypt.hash('demo1234', 10);
  const demoUser = await User.create({
    email: 'demo@statesync.dev',
    passwordHash,
    name: 'Alex Rivera',
    role: 'owner',
    devices: [
      {
        deviceId: 'seed-laptop-a',
        name: 'MacBook Pro (Seed)',
        lastSeen: new Date(Date.now() - 1000 * 60 * 5),
      },
    ],
  });

  await Dashboard.create({
    title: 'Sales Dashboard',
    description: 'Q4 revenue, pipeline velocity, and regional conversion metrics',
    ownerId: demoUser._id,
    templateId: 'sales-analytics',
    workflowStep: 'widgets',
    widgets: [
      {
        id: 'w-kpi-mrr',
        type: 'kpi',
        title: 'Monthly Recurring Revenue',
        layout: { i: 'w-kpi-mrr', x: 0, y: 0, w: 3, h: 2 },
        config: { value: '$142,850', delta: '+18.2%', subtitle: 'vs last month' },
      },
      {
        id: 'w-kpi-conv',
        type: 'kpi',
        title: 'Net Conversion Rate',
        layout: { i: 'w-kpi-conv', x: 3, y: 0, w: 3, h: 2 },
        config: { value: '24.6%', delta: '+3.1%', subtitle: 'qualified pipeline' },
      },
      {
        id: 'w-line-rev',
        type: 'line',
        title: 'Revenue Growth (6M)',
        layout: { i: 'w-line-rev', x: 0, y: 2, w: 6, h: 4 },
        config: { color: '#6366f1', showGrid: true },
      },
      {
        id: 'w-bar-reg',
        type: 'bar',
        title: 'Sales by Region',
        layout: { i: 'w-bar-reg', x: 6, y: 0, w: 6, h: 4 },
        config: { color: '#06b6d4', showGrid: true },
      },
      {
        id: 'w-table-deals',
        type: 'table',
        title: 'Top Enterprise Deals',
        layout: { i: 'w-table-deals', x: 6, y: 4, w: 6, h: 3 },
        config: { limit: 4 },
      },
    ],
  });

  console.log('[seed] Created demo user (demo@statesync.dev / demo1234) and Sales Dashboard');
}

// Allow running directly via `npm run seed`
const isDirectRun = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  connectDB()
    .then(() => ensureSeedData())
    .then(() => disconnectDB())
    .then(() => {
      console.log('[seed] Done');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}
