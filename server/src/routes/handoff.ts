import { Router, type Response } from 'express';
import { randomBytes, randomUUID } from 'crypto';
import { HandoffToken } from '../models/HandoffToken.js';
import { User } from '../models/User.js';
import { requireAuth, signAuthToken, type AuthRequest } from '../middleware/auth.js';

const router = Router();

// Create a short-lived (5 min) QR handoff token
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { dashboardId, deviceName, snapshot } = req.body as {
      dashboardId?: string;
      deviceName?: string;
      snapshot?: Record<string, unknown>;
    };

    if (!dashboardId || !snapshot) {
      res.status(400).json({ error: 'dashboardId and snapshot are required' });
      return;
    }

    const code = randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await HandoffToken.create({
      code,
      userId: req.auth?.userId,
      dashboardId,
      sourceDeviceName: deviceName ?? 'Device A',
      snapshot,
      expiresAt,
    });

    res.status(201).json({
      code,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err) {
    console.error('[handoff/create]', err);
    res.status(500).json({ error: 'Failed to create handoff token' });
  }
});

// Claim a handoff token from Device B (returns JWT + exact snapshot)
router.post('/claim', async (req, res: Response) => {
  try {
    const { code, deviceName } = req.body as { code?: string; deviceName?: string };
    if (!code) {
      res.status(400).json({ error: 'code is required' });
      return;
    }

    const record = await HandoffToken.findOneAndDelete({ code });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      res.status(404).json({ error: 'Handoff token expired or invalid' });
      return;
    }

    const user = await User.findById(record.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const newDeviceId = randomUUID();
    const resolvedName = deviceName?.trim() || 'Mobile / Handoff Device';
    user.devices.push({
      deviceId: newDeviceId,
      name: resolvedName,
      lastSeen: new Date(),
      userAgent: req.headers['user-agent'],
    });
    await user.save();

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      deviceId: newDeviceId,
    });

    res.json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        devices: user.devices,
      },
      device: {
        deviceId: newDeviceId,
        name: resolvedName,
      },
      dashboardId: record.dashboardId,
      sourceDeviceName: record.sourceDeviceName,
      snapshot: record.snapshot,
    });
  } catch (err) {
    console.error('[handoff/claim]', err);
    res.status(500).json({ error: 'Failed to claim handoff token' });
  }
});

export default router;
