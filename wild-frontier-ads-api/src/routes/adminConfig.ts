import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { AdCampaign, AdPlacement, LOCATIONS, PLACEMENT_IDS, Setting } from '../models';
import { analytics } from '../services/analytics';
import { saveImage } from '../services/upload';

export const adminConfigRouter = Router();

adminConfigRouter.get('/placements', async (_req, res) => {
  res.json(await AdPlacement.find().sort({ placementId: 1 }).lean());
});

adminConfigRouter.patch('/placements/:id', async (req, res) => {
  const data = z
    .object({
      assignedCampaignId: z.string().nullable(),
      displayLocations: z.array(z.enum(LOCATIONS)),
      status: z.enum(['active', 'inactive']),
    })
    .partial()
    .parse(req.body);

  const placementId = z.enum(PLACEMENT_IDS).parse(req.params.id);

  if (data.assignedCampaignId) {
    const fits = await AdCampaign.exists({ campaignId: data.assignedCampaignId, deletedAt: null, positions: placementId });
    if (!fits) return void res.status(400).json({ error: 'That campaign does not target this position' });
  }
  const updated = await AdPlacement.findOneAndUpdate({ placementId }, data, { returnDocument: 'after' });
  if (!updated) return void res.status(404).json({ error: 'Position not found' });
  res.json(updated);
});

adminConfigRouter.get('/settings', async (_req, res) => {
  const s = await Setting.findOne({ key: 'global' }).lean();
  res.json({ rotationIntervalSeconds: s?.rotationIntervalSeconds ?? 60 });
});

adminConfigRouter.patch('/settings', async (req, res) => {
  const data = z.object({ rotationIntervalSeconds: z.number().int().min(10).max(3600) }).parse(req.body);
  await Setting.updateOne({ key: 'global' }, data, { upsert: true });
  res.json(data);
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

adminConfigRouter.post('/uploads', upload.single('image'), async (req, res) => {
  const url = req.file && (await saveImage(req.file.buffer));
  if (!url) return void res.status(400).json({ error: 'Upload a PNG, JPEG, WebP or GIF up to 2 MB' });
  res.status(201).json({ url });
});

adminConfigRouter.get('/analytics', async (req, res) => {
  const q = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional() }).parse(req.query);
  const to = q.to ?? new Date();
  const from = q.from ?? new Date(to.getTime() - 30 * 24 * 60 * 60_000);
  res.json(await analytics(from, to));
});
