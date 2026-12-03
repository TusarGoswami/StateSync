import { Router, type Response } from 'express';
import { SessionSnapshot, type ISnapshotData } from '../models/SessionSnapshot.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/latest', async (req: AuthRequest, res: Response) => {
  try {
    const dashboardId = String(req.query.dashboardId ?? '');
    if (!dashboardId) {
      res.status(400).json({ error: 'dashboardId query param is required' });
      return;
    }

    const snapshots = await SessionSnapshot.find({
      userId: req.auth?.userId,
      dashboardId,
    }).sort({ updatedAt: -1 });

    res.json({
      latest: snapshots[0] ?? null,
      allDevices: snapshots,
    });
  } catch (err) {
    console.error('[snapshots/latest]', err);
    res.status(500).json({ error: 'Failed to load snapshots' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { dashboardId, deviceId, deviceName, version, lamportClock, snapshot, force } =
      req.body as {
        dashboardId?: string;
        deviceId?: string;
        deviceName?: string;
        version?: number;
        lamportClock?: number;
        snapshot?: ISnapshotData;
        force?: boolean;
      };

    if (!dashboardId || !deviceId || !snapshot) {
      res.status(400).json({ error: 'dashboardId, deviceId, and snapshot are required' });
      return;
    }

    const incomingVersion = version ?? 1;
    const incomingLamport = lamportClock ?? 1;

    // Check if another device has a newer or concurrent conflicting snapshot
    if (!force) {
      const latestOther = await SessionSnapshot.findOne({
        userId: req.auth?.userId,
        dashboardId,
        deviceId: { $ne: deviceId },
      }).sort({ lamportClock: -1, updatedAt: -1 });

      const latestSnakeTicks = (latestOther?.snapshot as { snakeState?: { tickCount?: number } })
        ?.snakeState?.tickCount;
      const incomingSnakeTicks = (snapshot as { snakeState?: { tickCount?: number } })?.snakeState
        ?.tickCount;
      const snakeDiverged =
        typeof latestSnakeTicks === 'number' &&
        typeof incomingSnakeTicks === 'number' &&
        latestSnakeTicks !== incomingSnakeTicks &&
        (snapshot as { activeApp?: string }).activeApp === 'snake';

      if (
        latestOther &&
        latestOther.lamportClock >= incomingLamport &&
        (latestOther.snapshot.workflowStep !== snapshot.workflowStep || snakeDiverged)
      ) {
        res.status(409).json({
          conflict: true,
          reason: 'Concurrent workflow/UI state detected from another device',
          serverSnapshot: latestOther,
        });
        return;
      }
    }

    const saved = await SessionSnapshot.findOneAndUpdate(
      { userId: req.auth?.userId, dashboardId, deviceId },
      {
        userId: req.auth?.userId,
        dashboardId,
        deviceId,
        deviceName: deviceName ?? 'Web Browser',
        version: incomingVersion,
        lamportClock: incomingLamport,
        snapshot,
      },
      { upsert: true, new: true }
    );

    res.json({ snapshot: saved });
  } catch (err) {
    console.error('[snapshots/save]', err);
    res.status(500).json({ error: 'Failed to save snapshot' });
  }
});

router.post('/simulate-conflict', async (req: AuthRequest, res: Response) => {
  try {
    const { dashboardId, currentLamport, currentStep } = req.body as {
      dashboardId?: string;
      currentLamport?: number;
      currentStep?: string;
    };
    if (!dashboardId) {
      res.status(400).json({ error: 'dashboardId is required' });
      return;
    }

    const altStep = currentStep === 'configure' ? 'widgets' : 'configure';
    const nextLamport = (currentLamport ?? 1) + 5;

    const simulated = await SessionSnapshot.findOneAndUpdate(
      { userId: req.auth?.userId, dashboardId, deviceId: 'sim-tablet-b' },
      {
        userId: req.auth?.userId,
        dashboardId,
        deviceId: 'sim-tablet-b',
        deviceName: 'Tablet B (Simulated)',
        version: 99,
        lamportClock: nextLamport,
        snapshot: {
          route: '/designer',
          scrollOffset: { x: 0, y: 180 },
          openPanels: { palette: true, inspector: true, xray: false },
          zoom: 0.9,
          selectedWidgetIds: ['w-line-rev'],
          workflowStep: altStep,
          workflowSnapshot: {},
          draftCalculations: {
            targetMarginPct: 34,
            taxRatePct: 10,
            notes: 'Tablet B edit: adjusted Q4 margin target to 34% during flight.',
          },
          role: 'owner',
          unsavedCount: 3,
          activeApp: 'snake',
          snakeState: {
            snake: [
              { x: 11, y: 6 },
              { x: 10, y: 6 },
              { x: 9, y: 6 },
              { x: 8, y: 6 },
            ],
            direction: 'RIGHT',
            food: { x: 15, y: 12 },
            score: 120,
            speed: 145,
            tickCount: 48,
            rngSeed: 133790,
            paused: true,
            gameOver: false,
          },
        },
      },
      { upsert: true, new: true }
    );

    res.json({ conflictSnapshot: simulated });
  } catch (err) {
    console.error('[snapshots/simulate-conflict]', err);
    res.status(500).json({ error: 'Failed to simulate conflict' });
  }
});

export default router;
