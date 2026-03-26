import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';

const router = Router();

// GET /api/price-list
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { category, search, active_only } = req.query;

    let query = 'SELECT * FROM price_list WHERE 1=1';
    const params: (string | number)[] = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category as string);
    }

    if (active_only === 'true') {
      query += ' AND is_active = 1';
    }

    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    query += ' ORDER BY category, sort_order, name';

    const items = db.prepare(query).all(...params);
    res.json(items);
  } catch (error) {
    console.error('Get price list error:', error);
    res.status(500).json({ error: 'Failed to fetch price list' });
  }
});

// GET /api/price-list/categories
router.get('/categories', (_req: Request, res: Response) => {
  try {
    const db = getDb();
    const categories = db.prepare(
      'SELECT DISTINCT category FROM price_list ORDER BY category'
    ).all() as { category: string }[];
    res.json(categories.map(c => c.category));
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /api/price-list/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const item = db.prepare('SELECT * FROM price_list WHERE id = ?').get(req.params.id);

    if (!item) {
      return res.status(404).json({ error: 'Price list item not found' });
    }

    return res.json(item);
  } catch (error) {
    console.error('Get price list item error:', error);
    return res.status(500).json({ error: 'Failed to fetch price list item' });
  }
});

// POST /api/price-list
router.post('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { category, name, description, unit, price, vat_applicable, is_active, sort_order } = req.body;

    if (!category || !name || price === undefined) {
      return res.status(400).json({ error: 'Category, name and price are required' });
    }

    const id = uuidv4();

    db.prepare(`
      INSERT INTO price_list (id, category, name, description, unit, price, vat_applicable, is_active, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      category,
      name,
      description || null,
      unit || 'each',
      price,
      vat_applicable !== undefined ? (vat_applicable ? 1 : 0) : 1,
      is_active !== undefined ? (is_active ? 1 : 0) : 1,
      sort_order || 0
    );

    const item = db.prepare('SELECT * FROM price_list WHERE id = ?').get(id);
    return res.status(201).json(item);
  } catch (error) {
    console.error('Create price list item error:', error);
    return res.status(500).json({ error: 'Failed to create price list item' });
  }
});

// PUT /api/price-list/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { category, name, description, unit, price, vat_applicable, is_active, sort_order } = req.body;

    const existing = db.prepare('SELECT * FROM price_list WHERE id = ?').get(req.params.id) as Record<string, string | number> | undefined;
    if (!existing) {
      return res.status(404).json({ error: 'Price list item not found' });
    }

    db.prepare(`
      UPDATE price_list
      SET category = ?, name = ?, description = ?, unit = ?, price = ?, vat_applicable = ?, is_active = ?, sort_order = ?
      WHERE id = ?
    `).run(
      category || existing.category,
      name || existing.name,
      description !== undefined ? description : existing.description,
      unit || existing.unit,
      price !== undefined ? price : existing.price,
      vat_applicable !== undefined ? (vat_applicable ? 1 : 0) : existing.vat_applicable,
      is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      sort_order !== undefined ? sort_order : existing.sort_order,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM price_list WHERE id = ?').get(req.params.id);
    return res.json(updated);
  } catch (error) {
    console.error('Update price list item error:', error);
    return res.status(500).json({ error: 'Failed to update price list item' });
  }
});

// DELETE /api/price-list/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM price_list WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Price list item not found' });
    }

    db.prepare('DELETE FROM price_list WHERE id = ?').run(req.params.id);
    return res.json({ message: 'Price list item deleted successfully' });
  } catch (error) {
    console.error('Delete price list item error:', error);
    return res.status(500).json({ error: 'Failed to delete price list item' });
  }
});

export default router;
