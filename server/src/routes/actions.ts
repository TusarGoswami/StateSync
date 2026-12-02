import { Router, type Response } from 'express';
import { PendingAction } from '../models/PendingAction.js';
import { Dashboard } from '../models/Dashboard.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.post('/execute', async (req: AuthRequest, res: Response) => {
  try {
    const { idempotencyKey, dashboardId, actionType, payload } = req.body as {
      idempotencyKey?: string;
      dashboardId?: string;
      actionType?: 'publish' | 'save';
      payload?: Record<string, unknown>;
    };

    if (!idempotencyKey || !dashboardId || !actionType) {
      res.status(400).json({ error: 'idempotencyKey, dashboardId, and actionType are required' });
      return;
    }

    // RBAC check on server
    if (req.auth?.role === 'viewer') {
      res.status(403).json({ error: 'Permission denied: viewer role cannot execute mutations' });
      return;
    }

    // Idempotency check: if already completed, return the stored result safely
    const existing = await PendingAction.findOne({ idempotencyKey });
    if (existing && existing.status === 'completed') {
      res.json({
        idempotentReplay: true,
        action: existing,
        result: existing.result ?? {},
      });
      return;
    }

    const dashboard = await Dashboard.findOne({
      _id: dashboardId,
      ownerId: req.auth?.userId,
    });
    if (!dashboard) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }

    let result: Record<string, unknown> = {};
    if (actionType === 'publish') {
      dashboard.published = true;
      dashboard.publishedAt = new Date();
      dashboard.workflowStep = 'publish';
      await dashboard.save();
      result = {
        published: true,
        publishedAt: dashboard.publishedAt.toISOString(),
      };
    } else if (actionType === 'save') {
      await dashboard.save();
      result = { savedAt: new Date().toISOString() };
    }

    const action = await PendingAction.findOneAndUpdate(
      { idempotencyKey },
      {
        idempotencyKey,
        userId: req.auth?.userId,
        dashboardId,
        deviceId: req.auth?.deviceId ?? 'unknown',
        actionType,
        payload: payload ?? {},
        status: 'completed',
        result,
      },
      { upsert: true, new: true }
    );

    res.json({
      idempotentReplay: false,
      action,
      result,
    });
  } catch (err) {
    console.error('[actions/execute]', err);
    res.status(500).json({ error: 'Action execution failed' });
  }
});

export default router;
