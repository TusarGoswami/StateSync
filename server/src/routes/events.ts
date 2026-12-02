import { Router, type Response } from 'express';
import { EventLog } from '../models/EventLog.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const dashboardId = String(req.query.dashboardId ?? '');
    if (!dashboardId) {
      res.status(400).json({ error: 'dashboardId query param is required' });
      return;
    }

    const events = await EventLog.find({
      userId: req.auth?.userId,
      dashboardId,
    })
      .sort({ createdAt: 1 })
      .limit(100);

    res.json({ events });
  } catch (err) {
    console.error('[events/list]', err);
    res.status(500).json({ error: 'Failed to load event log' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { dashboardId, deviceId, deviceName, eventType, summary, lamportClock, stateSnapshot } =
      req.body as {
        dashboardId?: string;
        deviceId?: string;
        deviceName?: string;
        eventType?: string;
        summary?: string;
        lamportClock?: number;
        stateSnapshot?: {
          widgets: unknown[];
          workflowStep: string;
          draftCalculations: Record<string, unknown>;
        };
      };

    if (!dashboardId || !eventType || !summary || !stateSnapshot) {
      res.status(400).json({ error: 'dashboardId, eventType, summary, and stateSnapshot are required' });
      return;
    }

    const event = await EventLog.create({
      userId: req.auth?.userId,
      dashboardId,
      deviceId: deviceId ?? req.auth?.deviceId ?? 'unknown',
      deviceName: deviceName ?? 'Web Browser',
      eventType,
      summary,
      lamportClock: lamportClock ?? 1,
      stateSnapshot,
    });

    res.status(201).json({ event });
  } catch (err) {
    console.error('[events/create]', err);
    res.status(500).json({ error: 'Failed to append event' });
  }
});

export default router;
