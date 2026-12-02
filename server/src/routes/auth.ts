import { Router, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { User, type UserRole } from '../models/User.js';
import { Dashboard } from '../models/Dashboard.js';
import { requireAuth, signAuthToken, type AuthRequest } from '../middleware/auth.js';

const router = Router();

function upsertDevice(
  devices: Array<{ deviceId: string; name: string; lastSeen: Date; userAgent?: string }>,
  deviceId: string,
  deviceName: string,
  userAgent?: string
) {
  const existing = devices.find((d) => d.deviceId === deviceId);
  if (existing) {
    existing.name = deviceName || existing.name;
    existing.lastSeen = new Date();
    if (userAgent) existing.userAgent = userAgent;
  } else {
    devices.push({
      deviceId,
      name: deviceName || 'Unknown Device',
      lastSeen: new Date(),
      userAgent,
    });
  }
}

router.post('/register', async (req, res: Response) => {
  try {
    const { email, password, name, deviceId, deviceName, role } = req.body as {
      email?: string;
      password?: string;
      name?: string;
      deviceId?: string;
      deviceName?: string;
      role?: UserRole;
    };

    if (!email || !password || !name) {
      res.status(400).json({ error: 'email, password, and name are required' });
      return;
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const resolvedDeviceId = deviceId?.trim() || randomUUID();
    const resolvedDeviceName = deviceName?.trim() || 'Web Browser';
    const resolvedRole: UserRole = role && ['owner', 'editor', 'viewer'].includes(role) ? role : 'owner';

    const user = await User.create({
      email: email.toLowerCase().trim(),
      passwordHash,
      name: name.trim(),
      role: resolvedRole,
      devices: [
        {
          deviceId: resolvedDeviceId,
          name: resolvedDeviceName,
          lastSeen: new Date(),
          userAgent: req.headers['user-agent'],
        },
      ],
    });

    // Create a starter dashboard for the newly registered user
    await Dashboard.create({
      title: `${user.name}'s Analytics`,
      description: 'Starter dashboard created on signup',
      ownerId: user._id,
      templateId: 'sales-analytics',
      workflowStep: 'widgets',
      widgets: [
        {
          id: 'w-kpi-1',
          type: 'kpi',
          title: 'Monthly Revenue',
          layout: { i: 'w-kpi-1', x: 0, y: 0, w: 3, h: 2 },
          config: { value: '$48,290', delta: '+12.4%', subtitle: 'vs last 30 days' },
        },
        {
          id: 'w-line-1',
          type: 'line',
          title: 'Revenue Trend',
          layout: { i: 'w-line-1', x: 3, y: 0, w: 6, h: 4 },
          config: { metric: 'revenue', period: '6m' },
        },
      ],
    });

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      deviceId: resolvedDeviceId,
    });

    res.status(201).json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        devices: user.devices,
      },
      device: {
        deviceId: resolvedDeviceId,
        name: resolvedDeviceName,
      },
    });
  } catch (err) {
    console.error('[auth/register]', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res: Response) => {
  try {
    const { email, password, deviceId, deviceName } = req.body as {
      email?: string;
      password?: string;
      deviceId?: string;
      deviceName?: string;
    };

    if (!email || !password) {
      res.status(400).json({ error: 'email and password are required' });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const resolvedDeviceId = deviceId?.trim() || randomUUID();
    const resolvedDeviceName = deviceName?.trim() || 'Web Browser';

    upsertDevice(user.devices, resolvedDeviceId, resolvedDeviceName, req.headers['user-agent']);
    await user.save();

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      deviceId: resolvedDeviceId,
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
        deviceId: resolvedDeviceId,
        name: resolvedDeviceName,
      },
    });
  } catch (err) {
    console.error('[auth/login]', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.auth?.userId).select('-passwordHash');
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Update lastSeen for current device
    if (req.auth?.deviceId) {
      const dev = user.devices.find((d) => d.deviceId === req.auth?.deviceId);
      if (dev) {
        dev.lastSeen = new Date();
        await user.save();
      }
    }

    res.json({
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        devices: user.devices,
      },
      currentDeviceId: req.auth?.deviceId,
    });
  } catch (err) {
    console.error('[auth/me]', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

router.patch('/role', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { role } = req.body as { role?: UserRole };
    if (!role || !['owner', 'editor', 'viewer'].includes(role)) {
      res.status(400).json({ error: 'Valid role (owner, editor, viewer) is required' });
      return;
    }
    const user = await User.findByIdAndUpdate(
      req.auth?.userId,
      { role },
      { new: true }
    ).select('-passwordHash');
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      deviceId: req.auth?.deviceId ?? 'unknown',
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
    });
  } catch (err) {
    console.error('[auth/role]', err);
    res.status(500).json({ error: 'Failed to update role' });
  }
});

export default router;
