import { Router } from 'express';
import { z } from 'zod';
import { AdCampaign, AdPlacement, PLACEMENT_IDS } from '../models';
import { safeDestination } from '../services/destination';

export const adminAdsRouter = Router();

const httpUrl = z.string().max(2000).url().refine((u) => /^https?:\/\//i.test(u), 'Must be an http(s) URL');

const fields = z.object({
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(140),
  imageUrl: httpUrl,
  destinationUrl: z.string().max(2000).transform((v, ctx) => {
    const url = safeDestination(v);
    if (url) return url;
    ctx.addIssue({ code: 'custom', message: 'Destination is not an approved http(s) URL' });
    return z.NEVER;
  }),
  status: z.enum(['active', 'inactive']),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable(),
  priority: z.number().int().min(0).max(1000),
  positions: z.array(z.enum(PLACEMENT_IDS)).min(1).transform((p) => [...new Set(p)]),
});

const badDates = (start: Date, end: Date | null | undefined) => !!end && end <= start;
const DATE_ERROR = { error: 'endDate must be after startDate' };

adminAdsRouter.get('/', async (_req, res) => {
  res.json(await AdCampaign.find({ deletedAt: null }).sort({ createdAt: -1 }).lean());
});

adminAdsRouter.get('/:id', async (req, res) => {
  const found = await AdCampaign.findOne({ campaignId: req.params.id, deletedAt: null }).lean();
  if (!found) return void res.status(404).json({ error: 'Campaign not found' });
  res.json(found);
});

adminAdsRouter.post('/', async (req, res) => {
  const data = fields
    .extend({ status: fields.shape.status.default('inactive'), priority: fields.shape.priority.default(0), endDate: fields.shape.endDate.default(null) })
    .parse(req.body);
  if (badDates(data.startDate, data.endDate)) return void res.status(400).json(DATE_ERROR);
  res.status(201).json(await AdCampaign.create(data));
});

adminAdsRouter.patch('/:id', async (req, res) => {
  const data = fields.partial().parse(req.body);
  const campaign = await AdCampaign.findOne({ campaignId: req.params.id, deletedAt: null });
  if (!campaign) return void res.status(404).json({ error: 'Campaign not found' });
  campaign.set(data);
  if (badDates(campaign.startDate, campaign.endDate)) return void res.status(400).json(DATE_ERROR);
  await campaign.save();
  res.json(campaign);
});

adminAdsRouter.patch('/:id/status', async (req, res) => {
  const { status } = z.object({ status: fields.shape.status }).parse(req.body);
  const updated = await AdCampaign.findOneAndUpdate({ campaignId: req.params.id, deletedAt: null }, { status }, { returnDocument: 'after' });
  if (!updated) return void res.status(404).json({ error: 'Campaign not found' });
  res.json(updated);
});

adminAdsRouter.delete('/:id', async (req, res) => {
  const deleted = await AdCampaign.findOneAndUpdate(
    { campaignId: req.params.id, deletedAt: null },
    { deletedAt: new Date(), status: 'inactive' }
  );
  if (!deleted) return void res.status(404).json({ error: 'Campaign not found' });
  await AdPlacement.updateMany({ assignedCampaignId: req.params.id }, { assignedCampaignId: null });
  res.status(204).end();
});
