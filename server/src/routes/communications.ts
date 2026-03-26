import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../database';

const router = Router();

// Mock send functions for each channel
async function sendWhatsApp(to: string, message: string): Promise<{ success: boolean; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';

  if (!accountSid || !authToken || accountSid === 'your_account_sid') {
    console.log(`[MOCK WhatsApp] To: ${to} | Message: ${message.substring(0, 50)}...`);
    return { success: true, sid: `MOCK_WA_${uuidv4().substring(0, 8)}` };
  }

  try {
    const twilio = require('twilio')(accountSid, authToken);
    const result = await twilio.messages.create({
      from: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`,
      to: to.startsWith('whatsapp:') ? to : `whatsapp:${to}`,
      body: message,
    });
    return { success: true, sid: result.sid };
  } catch (err: unknown) {
    const error = err as Error;
    console.error('WhatsApp send error:', error.message);
    return { success: false, error: error.message };
  }
}

async function sendSMS(to: string, message: string): Promise<{ success: boolean; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_SMS_NUMBER;

  if (!accountSid || !authToken || accountSid === 'your_account_sid') {
    console.log(`[MOCK SMS] To: ${to} | Message: ${message.substring(0, 50)}...`);
    return { success: true, sid: `MOCK_SMS_${uuidv4().substring(0, 8)}` };
  }

  try {
    const twilio = require('twilio')(accountSid, authToken);
    const result = await twilio.messages.create({ from, to, body: message });
    return { success: true, sid: result.sid };
  } catch (err: unknown) {
    const error = err as Error;
    console.error('SMS send error:', error.message);
    return { success: false, error: error.message };
  }
}

async function initiateVoiceCall(to: string): Promise<{ success: boolean; sid?: string; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_VOICE_NUMBER;

  if (!accountSid || !authToken || accountSid === 'your_account_sid') {
    console.log(`[MOCK VOICE CALL] To: ${to}`);
    return { success: true, sid: `MOCK_CALL_${uuidv4().substring(0, 8)}` };
  }

  try {
    const twilio = require('twilio')(accountSid, authToken);
    const result = await twilio.calls.create({
      from,
      to,
      twiml: '<Response><Say>Hello, this is Bayline Carpentry calling. Please hold while we connect you.</Say></Response>',
    });
    return { success: true, sid: result.sid };
  } catch (err: unknown) {
    const error = err as Error;
    console.error('Voice call error:', error.message);
    return { success: false, error: error.message };
  }
}

async function sendMessenger(recipientId: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const pageAccessToken = process.env.FB_PAGE_ACCESS_TOKEN;

  if (!pageAccessToken || pageAccessToken === 'your_page_access_token') {
    console.log(`[MOCK Messenger] To: ${recipientId} | Message: ${message.substring(0, 50)}...`);
    return { success: true, messageId: `MOCK_MSG_${uuidv4().substring(0, 8)}` };
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${pageAccessToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text: message },
      }),
    });
    const data = await response.json() as { message_id?: string; error?: { message: string } };
    if (data.error) return { success: false, error: data.error.message };
    return { success: true, messageId: data.message_id };
  } catch (err: unknown) {
    const error = err as Error;
    return { success: false, error: error.message };
  }
}

async function sendEmail(to: string, subject: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const fromEmail = process.env.SMTP_FROM || 'info@baylinecarpentry.co.uk';

  if (!smtpHost || !smtpUser || smtpUser === 'your_smtp_user') {
    console.log(`[MOCK Email] To: ${to} | Subject: ${subject} | Message: ${message.substring(0, 50)}...`);
    return { success: true, messageId: `MOCK_EMAIL_${uuidv4().substring(0, 8)}` };
  }

  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransporter({
      host: smtpHost,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: smtpUser, pass: smtpPass },
    });

    const result = await transporter.sendMail({
      from: fromEmail,
      to,
      subject,
      text: message,
      html: `<p>${message.replace(/\n/g, '<br>')}</p>`,
    });
    return { success: true, messageId: result.messageId };
  } catch (err: unknown) {
    const error = err as Error;
    console.error('Email send error:', error.message);
    return { success: false, error: error.message };
  }
}

// GET /api/communications
router.get('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { lead_id, contact_id, channel } = req.query;

    let query = `
      SELECT comm.*,
        l.name as lead_name, l.phone as lead_phone,
        c.name as contact_name, c.phone as contact_phone
      FROM communications comm
      LEFT JOIN leads l ON comm.lead_id = l.id
      LEFT JOIN contacts c ON comm.contact_id = c.id
      WHERE 1=1
    `;
    const params: string[] = [];

    if (lead_id) {
      query += ' AND comm.lead_id = ?';
      params.push(lead_id as string);
    }

    if (contact_id) {
      query += ' AND comm.contact_id = ?';
      params.push(contact_id as string);
    }

    if (channel) {
      query += ' AND comm.channel = ?';
      params.push(channel as string);
    }

    query += ' ORDER BY comm.timestamp DESC';

    const communications = db.prepare(query).all(...params);
    res.json(communications);
  } catch (error) {
    console.error('Get communications error:', error);
    res.status(500).json({ error: 'Failed to fetch communications' });
  }
});

// GET /api/communications/conversations - grouped by lead/contact
router.get('/conversations', (_req: Request, res: Response) => {
  try {
    const db = getDb();

    const conversations = db.prepare(`
      SELECT
        COALESCE(l.name, c.name, 'Unknown') as name,
        comm.lead_id,
        comm.contact_id,
        comm.channel,
        comm.message as last_message,
        comm.timestamp as last_timestamp,
        comm.direction as last_direction,
        comm.status as last_status,
        (SELECT COUNT(*) FROM communications sub
          WHERE (sub.lead_id = comm.lead_id OR sub.contact_id = comm.contact_id)
          AND sub.status != 'read' AND sub.direction = 'inbound') as unread_count
      FROM communications comm
      LEFT JOIN leads l ON comm.lead_id = l.id
      LEFT JOIN contacts c ON comm.contact_id = c.id
      WHERE comm.id IN (
        SELECT id FROM communications sub2
        WHERE (sub2.lead_id = comm.lead_id AND comm.lead_id IS NOT NULL)
           OR (sub2.contact_id = comm.contact_id AND comm.contact_id IS NOT NULL)
        ORDER BY sub2.timestamp DESC
        LIMIT 1
      )
      GROUP BY COALESCE(comm.lead_id, comm.contact_id)
      ORDER BY comm.timestamp DESC
    `).all();

    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// POST /api/communications/send
router.post('/send', async (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { lead_id, contact_id, channel, message, subject, phone, email: toEmail, messenger_id } = req.body;

    if (!channel || !message) {
      return res.status(400).json({ error: 'Channel and message are required' });
    }

    if (!lead_id && !contact_id) {
      return res.status(400).json({ error: 'Either lead_id or contact_id is required' });
    }

    let recipientPhone = phone;
    let recipientEmail = toEmail;

    if (!recipientPhone || !recipientEmail) {
      if (lead_id) {
        const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(lead_id) as { phone: string; email: string } | undefined;
        if (lead) {
          recipientPhone = recipientPhone || lead.phone;
          recipientEmail = recipientEmail || lead.email;
        }
      } else if (contact_id) {
        const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(contact_id) as { phone: string; email: string } | undefined;
        if (contact) {
          recipientPhone = recipientPhone || contact.phone;
          recipientEmail = recipientEmail || contact.email;
        }
      }
    }

    let sendResult: { success: boolean; sid?: string; messageId?: string; error?: string } = { success: false };
    let status = 'sent';

    switch (channel) {
      case 'whatsapp':
        if (!recipientPhone) return res.status(400).json({ error: 'Phone number required for WhatsApp' });
        sendResult = await sendWhatsApp(recipientPhone, message);
        break;
      case 'sms':
        if (!recipientPhone) return res.status(400).json({ error: 'Phone number required for SMS' });
        sendResult = await sendSMS(recipientPhone, message);
        break;
      case 'voice':
        if (!recipientPhone) return res.status(400).json({ error: 'Phone number required for voice call' });
        sendResult = await initiateVoiceCall(recipientPhone);
        break;
      case 'messenger':
        const fbId = messenger_id || recipientPhone;
        if (!fbId) return res.status(400).json({ error: 'Messenger ID required' });
        sendResult = await sendMessenger(fbId, message);
        break;
      case 'email':
        if (!recipientEmail) return res.status(400).json({ error: 'Email address required' });
        sendResult = await sendEmail(recipientEmail, subject || 'Message from Bayline Carpentry', message);
        break;
      default:
        return res.status(400).json({ error: `Unknown channel: ${channel}` });
    }

    if (!sendResult.success) {
      status = 'failed';
    }

    const commId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO communications (id, lead_id, contact_id, channel, direction, message, status, timestamp, metadata_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      commId,
      lead_id || null,
      contact_id || null,
      channel,
      'outbound',
      message,
      status,
      now,
      JSON.stringify({ ...sendResult, subject })
    );

    return res.json({
      success: sendResult.success,
      communication_id: commId,
      channel,
      status,
      ...(sendResult.sid && { sid: sendResult.sid }),
      ...(sendResult.messageId && { messageId: sendResult.messageId }),
      mock: !process.env.TWILIO_ACCOUNT_SID || process.env.TWILIO_ACCOUNT_SID === 'your_account_sid',
    });
  } catch (error) {
    console.error('Send communication error:', error);
    return res.status(500).json({ error: 'Failed to send communication' });
  }
});

// POST /api/communications (log incoming)
router.post('/', (req: Request, res: Response) => {
  try {
    const db = getDb();
    const { lead_id, contact_id, channel, direction, message, status, metadata } = req.body;

    if (!channel || !message) {
      return res.status(400).json({ error: 'Channel and message are required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO communications (id, lead_id, contact_id, channel, direction, message, status, timestamp, metadata_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      lead_id || null,
      contact_id || null,
      channel,
      direction || 'outbound',
      message,
      status || 'sent',
      now,
      JSON.stringify(metadata || {})
    );

    const comm = db.prepare('SELECT * FROM communications WHERE id = ?').get(id);
    return res.status(201).json(comm);
  } catch (error) {
    console.error('Create communication error:', error);
    return res.status(500).json({ error: 'Failed to create communication' });
  }
});

export default router;
