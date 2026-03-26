import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';

const router = Router();

// GET /api/contacts
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { search } = req.query;

    let query = `
      SELECT c.*,
        (SELECT COUNT(*) FROM jobs j WHERE j.contact_id = c.id) as jobs_count,
        (SELECT COALESCE(SUM(j.total_value), 0) FROM jobs j WHERE j.contact_id = c.id) as total_spent
      FROM contacts c
      WHERE 1=1
    `;
    const params: string[] = [];

    if (search) {
      query += ' AND (c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? OR c.company LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    query += ' ORDER BY c.name ASC';

    const contacts = db.prepare(query).all(...params);
    res.json(contacts);
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// GET /api/contacts/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const contact = db.prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM jobs j WHERE j.contact_id = c.id) as jobs_count,
        (SELECT COALESCE(SUM(j.total_value), 0) FROM jobs j WHERE j.contact_id = c.id) as total_spent
      FROM contacts c
      WHERE c.id = ?
    `).get(req.params.id);

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const jobs = db.prepare('SELECT * FROM jobs WHERE contact_id = ? ORDER BY created_at DESC').all(req.params.id);
    const quotes = db.prepare('SELECT * FROM quotes WHERE contact_id = ? ORDER BY created_at DESC').all(req.params.id);
    const communications = db.prepare(
      'SELECT * FROM communications WHERE contact_id = ? ORDER BY timestamp DESC LIMIT 20'
    ).all(req.params.id);

    return res.json({ ...contact as object, jobs, quotes, communications });
  } catch (error) {
    console.error('Get contact error:', error);
    return res.status(500).json({ error: 'Failed to fetch contact' });
  }
});

// POST /api/contacts
router.post('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { name, email, phone, address, company, notes, tags } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO contacts (id, name, email, phone, address, company, notes, tags, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      name,
      email || null,
      phone || null,
      address || null,
      company || null,
      notes || null,
      JSON.stringify(tags || []),
      now,
      now
    );

    const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id);
    return res.status(201).json(contact);
  } catch (error) {
    console.error('Create contact error:', error);
    return res.status(500).json({ error: 'Failed to create contact' });
  }
});

// PUT /api/contacts/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { name, email, phone, address, company, notes, tags } = req.body;

    const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id) as Record<string, string> | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE contacts
      SET name = ?, email = ?, phone = ?, address = ?, company = ?, notes = ?, tags = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name || existing.name,
      email !== undefined ? email : existing.email,
      phone !== undefined ? phone : existing.phone,
      address !== undefined ? address : existing.address,
      company !== undefined ? company : existing.company,
      notes !== undefined ? notes : existing.notes,
      tags !== undefined ? JSON.stringify(tags) : existing.tags,
      now,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id);
    return res.json(updated);
  } catch (error) {
    console.error('Update contact error:', error);
    return res.status(500).json({ error: 'Failed to update contact' });
  }
});

// DELETE /api/contacts/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
    return res.json({ message: 'Contact deleted successfully' });
  } catch (error) {
    console.error('Delete contact error:', error);
    return res.status(500).json({ error: 'Failed to delete contact' });
  }
});

export default router;
