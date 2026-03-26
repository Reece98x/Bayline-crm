import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';

const router = Router();

// GET /api/leads
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { status, channel, search } = req.query;

    let query = 'SELECT * FROM leads WHERE 1=1';
    const params: string[] = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status as string);
    }

    if (channel) {
      query += ' AND channel = ?';
      params.push(channel as string);
    }

    if (search) {
      query += ' AND (name LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY created_at DESC';

    const leads = db.prepare(query).all(...params);
    res.json(leads);
  } catch (error) {
    console.error('Get leads error:', error);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

// GET /api/leads/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    const communications = db.prepare(
      'SELECT * FROM communications WHERE lead_id = ? ORDER BY timestamp DESC'
    ).all(req.params.id);

    return res.json({ ...lead as object, communications });
  } catch (error) {
    console.error('Get lead error:', error);
    return res.status(500).json({ error: 'Failed to fetch lead' });
  }
});

// POST /api/leads
router.post('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { name, email, phone, source, status, notes, channel, facebook_ad_id } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO leads (id, name, email, phone, source, status, notes, channel, facebook_ad_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      name,
      email || null,
      phone || null,
      source || 'manual',
      status || 'new',
      notes || null,
      channel || 'email',
      facebook_ad_id || null,
      now,
      now
    );

    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
    return res.status(201).json(lead);
  } catch (error) {
    console.error('Create lead error:', error);
    return res.status(500).json({ error: 'Failed to create lead' });
  }
});

// PUT /api/leads/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { name, email, phone, source, status, notes, channel, facebook_ad_id } = req.body;

    const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    const now = new Date().toISOString();

    db.prepare(`
      UPDATE leads
      SET name = ?, email = ?, phone = ?, source = ?, status = ?, notes = ?, channel = ?, facebook_ad_id = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name || (existing as { name: string }).name,
      email !== undefined ? email : (existing as { email: string }).email,
      phone !== undefined ? phone : (existing as { phone: string }).phone,
      source || (existing as { source: string }).source,
      status || (existing as { status: string }).status,
      notes !== undefined ? notes : (existing as { notes: string }).notes,
      channel || (existing as { channel: string }).channel,
      facebook_ad_id !== undefined ? facebook_ad_id : (existing as { facebook_ad_id: string }).facebook_ad_id,
      now,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
    return res.json(updated);
  } catch (error) {
    console.error('Update lead error:', error);
    return res.status(500).json({ error: 'Failed to update lead' });
  }
});

// DELETE /api/leads/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    db.prepare('DELETE FROM leads WHERE id = ?').run(req.params.id);
    return res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    console.error('Delete lead error:', error);
    return res.status(500).json({ error: 'Failed to delete lead' });
  }
});

// POST /api/leads/:id/outreach
router.post('/:id/outreach', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id) as {
      id: string; name: string; phone: string; email: string; channel: string;
    } | undefined;

    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    const { channel, message } = req.body;
    const outreachChannel = channel || lead.channel;

    const commId = uuidv4();
    const now = new Date().toISOString();

    const defaultMessages: Record<string, string> = {
      whatsapp: `Hi ${lead.name}! This is Bayline Carpentry. We noticed your enquiry and would love to help. Can we arrange a free survey?`,
      sms: `Hi ${lead.name}, Bayline Carpentry here. Thanks for your enquiry - we'd love to help. Call us on 0121 XXX XXXX or reply to this message.`,
      email: `Dear ${lead.name},\n\nThank you for your enquiry with Bayline Carpentry. We specialise in high-quality door installation and would love to discuss your requirements.\n\nBest regards,\nBayline Carpentry Team`,
      messenger: `Hi ${lead.name}! Thanks for reaching out to Bayline Carpentry. We'd love to help with your door project. When would be a good time to chat?`,
      voice: `Outbound call initiated to ${lead.name} at ${lead.phone}`,
    };

    const outreachMessage = message || defaultMessages[outreachChannel] || defaultMessages.email;

    db.prepare(`
      INSERT INTO communications (id, lead_id, contact_id, channel, direction, message, status, timestamp, metadata_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      commId,
      lead.id,
      null,
      outreachChannel,
      'outbound',
      outreachMessage,
      'sent',
      now,
      JSON.stringify({ outreach: true, triggered_at: now })
    );

    return res.json({
      success: true,
      message: `Outreach sent via ${outreachChannel}`,
      channel: outreachChannel,
      communication_id: commId,
      mock: true,
    });
  } catch (error) {
    console.error('Outreach error:', error);
    return res.status(500).json({ error: 'Failed to send outreach' });
  }
});

export default router;
