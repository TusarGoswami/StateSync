import express from 'express';
import cors from 'cors';
import http from 'http';
import { env } from './config/env.js';
import { connectDB, isUsingMemoryDb } from './config/db.js';
import { ensureSeedData } from './seed.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboards.js';
import snapshotRoutes from './routes/snapshots.js';
import actionRoutes from './routes/actions.js';
import eventRoutes from './routes/events.js';
import handoffRoutes from './routes/handoff.js';
import { setupYjsWebSocket } from './ws/yjsServer.js';

const app = express();

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'statesync-server',
    memoryDb: isUsingMemoryDb(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboards', dashboardRoutes);
app.use('/api/snapshots', snapshotRoutes);
app.use('/api/actions', actionRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/handoff', handoffRoutes);

async function bootstrap() {
  await connectDB();
  await ensureSeedData();

  const server = http.createServer(app);
  setupYjsWebSocket(server);
  server.listen(env.port, () => {
    console.log(`[server] StateSync API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
