import { Router, type Response } from 'express';
import { Dashboard, type IWidget } from '../models/Dashboard.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const dashboards = await Dashboard.find({ ownerId: req.auth?.userId }).sort({ updatedAt: -1 });
    res.json({
      dashboards: dashboards.map((d) => ({
        id: d._id.toString(),
        title: d.title,
        description: d.description,
        templateId: d.templateId,
        workflowStep: d.workflowStep,
        widgets: d.widgets,
        published: d.published,
        publishedAt: d.publishedAt,
        updatedAt: d.updatedAt,
      })),
    });
  } catch (err) {
    console.error('[dashboards/list]', err);
    res.status(500).json({ error: 'Failed to list dashboards' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const dashboard = await Dashboard.findOne({
      _id: req.params.id,
      ownerId: req.auth?.userId,
    });
    if (!dashboard) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }
    res.json({
      dashboard: {
        id: dashboard._id.toString(),
        title: dashboard.title,
        description: dashboard.description,
        templateId: dashboard.templateId,
        workflowStep: dashboard.workflowStep,
        widgets: dashboard.widgets,
        published: dashboard.published,
        publishedAt: dashboard.publishedAt,
        updatedAt: dashboard.updatedAt,
      },
    });
  } catch (err) {
    console.error('[dashboards/get]', err);
    res.status(500).json({ error: 'Failed to get dashboard' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    if (req.auth?.role === 'viewer') {
      res.status(403).json({ error: 'Viewers cannot create dashboards' });
      return;
    }
    const { title, description, templateId, widgets } = req.body as {
      title?: string;
      description?: string;
      templateId?: string;
      widgets?: IWidget[];
    };

    const dashboard = await Dashboard.create({
      title: title?.trim() || 'Untitled Dashboard',
      description: description ?? '',
      ownerId: req.auth?.userId,
      templateId: templateId ?? 'sales-analytics',
      workflowStep: 'widgets',
      widgets: widgets ?? [],
    });

    res.status(201).json({
      dashboard: {
        id: dashboard._id.toString(),
        title: dashboard.title,
        description: dashboard.description,
        templateId: dashboard.templateId,
        workflowStep: dashboard.workflowStep,
        widgets: dashboard.widgets,
        published: dashboard.published,
        updatedAt: dashboard.updatedAt,
      },
    });
  } catch (err) {
    console.error('[dashboards/create]', err);
    res.status(500).json({ error: 'Failed to create dashboard' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (req.auth?.role === 'viewer') {
      res.status(403).json({ error: 'Viewers have read-only access' });
      return;
    }

    const { title, description, templateId, workflowStep, widgets, published } = req.body as {
      title?: string;
      description?: string;
      templateId?: string;
      workflowStep?: 'template' | 'widgets' | 'configure' | 'publish';
      widgets?: IWidget[];
      published?: boolean;
    };

    const dashboard = await Dashboard.findOne({
      _id: req.params.id,
      ownerId: req.auth?.userId,
    });
    if (!dashboard) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }

    if (title !== undefined) dashboard.title = title.trim();
    if (description !== undefined) dashboard.description = description;
    if (templateId !== undefined) dashboard.templateId = templateId;
    if (workflowStep !== undefined) dashboard.workflowStep = workflowStep;
    if (widgets !== undefined) dashboard.widgets = widgets;
    if (published !== undefined) {
      dashboard.published = published;
      if (published && !dashboard.publishedAt) {
        dashboard.publishedAt = new Date();
      }
    }

    await dashboard.save();

    res.json({
      dashboard: {
        id: dashboard._id.toString(),
        title: dashboard.title,
        description: dashboard.description,
        templateId: dashboard.templateId,
        workflowStep: dashboard.workflowStep,
        widgets: dashboard.widgets,
        published: dashboard.published,
        publishedAt: dashboard.publishedAt,
        updatedAt: dashboard.updatedAt,
      },
    });
  } catch (err) {
    console.error('[dashboards/update]', err);
    res.status(500).json({ error: 'Failed to update dashboard' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    if (req.auth?.role !== 'owner') {
      res.status(403).json({ error: 'Only owners can delete dashboards' });
      return;
    }
    const deleted = await Dashboard.findOneAndDelete({
      _id: req.params.id,
      ownerId: req.auth?.userId,
    });
    if (!deleted) {
      res.status(404).json({ error: 'Dashboard not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[dashboards/delete]', err);
    res.status(500).json({ error: 'Failed to delete dashboard' });
  }
});

export default router;
