import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';

const router = Router();

function generateQuoteNumber(db: ReturnType<typeof getDb>): string {
  const year = new Date().getFullYear();
  const count = (db.prepare('SELECT COUNT(*) as count FROM quotes').get() as { count: number }).count;
  return `QUO-${year}-${String(count + 1).padStart(3, '0')}`;
}

// GET /api/quotes
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { status, contact_id } = req.query;

    let query = `
      SELECT q.*, c.name as contact_name, c.email as contact_email, c.phone as contact_phone
      FROM quotes q
      LEFT JOIN contacts c ON q.contact_id = c.id
      WHERE 1=1
    `;
    const params: string[] = [];

    if (status) {
      query += ' AND q.status = ?';
      params.push(status as string);
    }

    if (contact_id) {
      query += ' AND q.contact_id = ?';
      params.push(contact_id as string);
    }

    query += ' ORDER BY q.created_at DESC';

    const quotes = db.prepare(query).all(...params);
    res.json(quotes);
  } catch (error) {
    console.error('Get quotes error:', error);
    res.status(500).json({ error: 'Failed to fetch quotes' });
  }
});

// GET /api/quotes/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const quote = db.prepare(`
      SELECT q.*, c.name as contact_name, c.email as contact_email, c.phone as contact_phone, c.address as contact_address
      FROM quotes q
      LEFT JOIN contacts c ON q.contact_id = c.id
      WHERE q.id = ?
    `).get(req.params.id);

    if (!quote) {
      return res.status(404).json({ error: 'Quote not found' });
    }

    return res.json(quote);
  } catch (error) {
    console.error('Get quote error:', error);
    return res.status(500).json({ error: 'Failed to fetch quote' });
  }
});

// POST /api/quotes
router.post('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { contact_id, job_id, status, items, notes, valid_until } = req.body;

    if (!contact_id) {
      return res.status(400).json({ error: 'Contact is required' });
    }

    const id = uuidv4();
    const quote_number = generateQuoteNumber(db);
    const now = new Date().toISOString();

    const itemsArray = items || [];
    const subtotal = itemsArray.reduce((sum: number, item: { total: number }) => sum + (item.total || 0), 0);
    const vat = Math.round(subtotal * 0.2 * 100) / 100;
    const total = Math.round((subtotal + vat) * 100) / 100;

    db.prepare(`
      INSERT INTO quotes (id, contact_id, job_id, quote_number, status, items_json, subtotal, vat, total, notes, valid_until, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      contact_id,
      job_id || null,
      quote_number,
      status || 'draft',
      JSON.stringify(itemsArray),
      subtotal,
      vat,
      total,
      notes || null,
      valid_until || null,
      now,
      now
    );

    const quote = db.prepare(`
      SELECT q.*, c.name as contact_name
      FROM quotes q LEFT JOIN contacts c ON q.contact_id = c.id
      WHERE q.id = ?
    `).get(id);
    return res.status(201).json(quote);
  } catch (error) {
    console.error('Create quote error:', error);
    return res.status(500).json({ error: 'Failed to create quote' });
  }
});

// PUT /api/quotes/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { contact_id, job_id, status, items, notes, valid_until } = req.body;

    const existing = db.prepare('SELECT * FROM quotes WHERE id = ?').get(req.params.id) as Record<string, string | number> | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Quote not found' });
    }

    const now = new Date().toISOString();

    const itemsArray = items !== undefined ? items : JSON.parse(existing.items_json as string || '[]');
    const subtotal = itemsArray.reduce((sum: number, item: { total: number }) => sum + (item.total || 0), 0);
    const vat = Math.round(subtotal * 0.2 * 100) / 100;
    const total = Math.round((subtotal + vat) * 100) / 100;

    db.prepare(`
      UPDATE quotes
      SET contact_id = ?, job_id = ?, status = ?, items_json = ?, subtotal = ?, vat = ?, total = ?, notes = ?, valid_until = ?, updated_at = ?
      WHERE id = ?
    `).run(
      contact_id !== undefined ? contact_id : existing.contact_id,
      job_id !== undefined ? job_id : existing.job_id,
      status || existing.status,
      JSON.stringify(itemsArray),
      subtotal,
      vat,
      total,
      notes !== undefined ? notes : existing.notes,
      valid_until !== undefined ? valid_until : existing.valid_until,
      now,
      req.params.id
    );

    const updated = db.prepare(`
      SELECT q.*, c.name as contact_name
      FROM quotes q LEFT JOIN contacts c ON q.contact_id = c.id
      WHERE q.id = ?
    `).get(req.params.id);
    return res.json(updated);
  } catch (error) {
    console.error('Update quote error:', error);
    return res.status(500).json({ error: 'Failed to update quote' });
  }
});

// DELETE /api/quotes/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM quotes WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Quote not found' });
    }

    db.prepare('DELETE FROM quotes WHERE id = ?').run(req.params.id);
    return res.json({ message: 'Quote deleted successfully' });
  } catch (error) {
    console.error('Delete quote error:', error);
    return res.status(500).json({ error: 'Failed to delete quote' });
  }
});

export default router;
