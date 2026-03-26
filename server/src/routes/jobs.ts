import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';

const router = Router();

// GET /api/jobs
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { status, contact_id, search } = req.query;

    let query = `
      SELECT j.*, c.name as contact_name, c.phone as contact_phone
      FROM jobs j
      LEFT JOIN contacts c ON j.contact_id = c.id
      WHERE 1=1
    `;
    const params: string[] = [];

    if (status) {
      query += ' AND j.status = ?';
      params.push(status as string);
    }

    if (contact_id) {
      query += ' AND j.contact_id = ?';
      params.push(contact_id as string);
    }

    if (search) {
      query += ' AND (j.title LIKE ? OR j.description LIKE ? OR c.name LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    query += ' ORDER BY j.scheduled_date ASC, j.created_at DESC';

    const jobs = db.prepare(query).all(...params);
    res.json(jobs);
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// GET /api/jobs/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const job = db.prepare(`
      SELECT j.*, c.name as contact_name, c.phone as contact_phone, c.email as contact_email, c.address as contact_address
      FROM jobs j
      LEFT JOIN contacts c ON j.contact_id = c.id
      WHERE j.id = ?
    `).get(req.params.id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const quotes = db.prepare('SELECT * FROM quotes WHERE job_id = ? ORDER BY created_at DESC').all(req.params.id);

    return res.json({ ...job as object, quotes });
  } catch (error) {
    console.error('Get job error:', error);
    return res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// POST /api/jobs
router.post('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { contact_id, title, description, status, priority, scheduled_date, total_value, notes } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO jobs (id, contact_id, title, description, status, priority, scheduled_date, total_value, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      contact_id || null,
      title,
      description || null,
      status || 'scheduled',
      priority || 'medium',
      scheduled_date || null,
      total_value || 0,
      notes || null,
      now,
      now
    );

    const job = db.prepare(`
      SELECT j.*, c.name as contact_name
      FROM jobs j LEFT JOIN contacts c ON j.contact_id = c.id
      WHERE j.id = ?
    `).get(id);
    return res.status(201).json(job);
  } catch (error) {
    console.error('Create job error:', error);
    return res.status(500).json({ error: 'Failed to create job' });
  }
});

// PUT /api/jobs/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { contact_id, title, description, status, priority, scheduled_date, completed_date, total_value, notes } = req.body;

    const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id) as Record<string, string | number> | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE jobs
      SET contact_id = ?, title = ?, description = ?, status = ?, priority = ?,
          scheduled_date = ?, completed_date = ?, total_value = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      contact_id !== undefined ? contact_id : existing.contact_id,
      title || existing.title,
      description !== undefined ? description : existing.description,
      status || existing.status,
      priority || existing.priority,
      scheduled_date !== undefined ? scheduled_date : existing.scheduled_date,
      completed_date !== undefined ? completed_date : existing.completed_date,
      total_value !== undefined ? total_value : existing.total_value,
      notes !== undefined ? notes : existing.notes,
      now,
      req.params.id
    );

    const updated = db.prepare(`
      SELECT j.*, c.name as contact_name
      FROM jobs j LEFT JOIN contacts c ON j.contact_id = c.id
      WHERE j.id = ?
    `).get(req.params.id);
    return res.json(updated);
  } catch (error) {
    console.error('Update job error:', error);
    return res.status(500).json({ error: 'Failed to update job' });
  }
});

// DELETE /api/jobs/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Job not found' });
    }

    db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id);
    return res.json({ message: 'Job deleted successfully' });
  } catch (error) {
    console.error('Delete job error:', error);
    return res.status(500).json({ error: 'Failed to delete job' });
  }
});

export default router;
