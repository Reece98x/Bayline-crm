import { Router, Request, Response } from 'express';
import { getDb } from '../database';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  try {
    const db = getDb();

    const totalLeads = (db.prepare('SELECT COUNT(*) as count FROM leads').get() as { count: number }).count;
    const newLeads = (db.prepare("SELECT COUNT(*) as count FROM leads WHERE status = 'new'").get() as { count: number }).count;
    const wonLeads = (db.prepare("SELECT COUNT(*) as count FROM leads WHERE status = 'won'").get() as { count: number }).count;
    const lostLeads = (db.prepare("SELECT COUNT(*) as count FROM leads WHERE status = 'lost'").get() as { count: number }).count;

    const conversionRate = totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0;

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekStartStr = weekStart.toISOString().split('T')[0];

    const jobsThisWeek = (db.prepare(
      "SELECT COUNT(*) as count FROM jobs WHERE scheduled_date >= ?"
    ).get(weekStartStr) as { count: number }).count;

    const quotedValueResult = db.prepare(
      "SELECT COALESCE(SUM(total), 0) as total FROM quotes WHERE status IN ('sent', 'draft')"
    ).get() as { total: number };

    const totalContacts = (db.prepare('SELECT COUNT(*) as count FROM contacts').get() as { count: number }).count;
    const totalJobs = (db.prepare('SELECT COUNT(*) as count FROM jobs').get() as { count: number }).count;

    const recentLeads = db.prepare(`
      SELECT * FROM leads ORDER BY created_at DESC LIMIT 10
    `).all();

    const upcomingJobs = db.prepare(`
      SELECT j.*, c.name as contact_name
      FROM jobs j
      LEFT JOIN contacts c ON j.contact_id = c.id
      WHERE j.status IN ('scheduled', 'in_progress')
      ORDER BY j.scheduled_date ASC
      LIMIT 5
    `).all();

    const leadsBySource = db.prepare(`
      SELECT source, COUNT(*) as count FROM leads GROUP BY source ORDER BY count DESC
    `).all();

    const leadsByChannel = db.prepare(`
      SELECT channel, COUNT(*) as count FROM leads GROUP BY channel ORDER BY count DESC
    `).all();

    const revenueCompleted = (db.prepare(
      "SELECT COALESCE(SUM(total_value), 0) as total FROM jobs WHERE status IN ('completed', 'invoiced')"
    ).get() as { total: number }).total;

    res.json({
      stats: {
        totalLeads,
        newLeads,
        wonLeads,
        lostLeads,
        conversionRate,
        jobsThisWeek,
        quotedValue: quotedValueResult.total,
        totalContacts,
        totalJobs,
        revenueCompleted,
      },
      recentLeads,
      upcomingJobs,
      leadsBySource,
      leadsByChannel,
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

export default router;
