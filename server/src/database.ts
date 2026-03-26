import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../bayline-crm.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeDatabase(db);
  }
  return db;
}

function initializeDatabase(db: Database.Database): void {
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      source TEXT DEFAULT 'manual',
      status TEXT DEFAULT 'new',
      notes TEXT,
      channel TEXT DEFAULT 'email',
      facebook_ad_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      address TEXT,
      company TEXT,
      notes TEXT,
      tags TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      contact_id TEXT,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'scheduled',
      priority TEXT DEFAULT 'medium',
      scheduled_date TEXT,
      completed_date TEXT,
      total_value REAL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (contact_id) REFERENCES contacts(id)
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      contact_id TEXT,
      job_id TEXT,
      quote_number TEXT NOT NULL,
      status TEXT DEFAULT 'draft',
      items_json TEXT DEFAULT '[]',
      subtotal REAL DEFAULT 0,
      vat REAL DEFAULT 0,
      total REAL DEFAULT 0,
      notes TEXT,
      valid_until TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (contact_id) REFERENCES contacts(id),
      FOREIGN KEY (job_id) REFERENCES jobs(id)
    );

    CREATE TABLE IF NOT EXISTS communications (
      id TEXT PRIMARY KEY,
      lead_id TEXT,
      contact_id TEXT,
      channel TEXT NOT NULL,
      direction TEXT DEFAULT 'outbound',
      message TEXT,
      status TEXT DEFAULT 'sent',
      timestamp TEXT DEFAULT (datetime('now')),
      metadata_json TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS price_list (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      unit TEXT DEFAULT 'each',
      price REAL NOT NULL,
      vat_applicable INTEGER DEFAULT 1,
      is_active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Seed data if tables are empty
  const priceCount = db.prepare('SELECT COUNT(*) as count FROM price_list').get() as { count: number };
  if (priceCount.count === 0) {
    seedPriceList(db);
  }

  const leadCount = db.prepare('SELECT COUNT(*) as count FROM leads').get() as { count: number };
  if (leadCount.count === 0) {
    seedSampleData(db);
  }
}

function seedPriceList(db: Database.Database): void {
  const insert = db.prepare(`
    INSERT INTO price_list (id, category, name, description, unit, price, vat_applicable, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const items = [
    // Internal Doors
    [uuidv4(), 'Internal Doors', 'Oak Veneer Internal Door', 'Supply and fit oak veneer internal door, includes frame and architrave', 'each', 180, 1, 1, 1],
    [uuidv4(), 'Internal Doors', 'White Primed Internal Door', 'Supply and fit white primed internal door, ready for painting', 'each', 150, 1, 1, 2],
    [uuidv4(), 'Internal Doors', 'Glazed Internal Door (Single)', 'Supply and fit single glazed internal door with safety glass', 'each', 220, 1, 1, 3],
    [uuidv4(), 'Internal Doors', 'Folding Internal Door', 'Supply and fit folding door per leaf, suitable for wardrobes and room dividers', 'per leaf', 160, 1, 1, 4],
    [uuidv4(), 'Internal Doors', 'Fire Door FD30', 'Supply and fit 30-minute fire door, compliant with building regulations', 'each', 280, 1, 1, 5],
    [uuidv4(), 'Internal Doors', 'Fire Door FD60', 'Supply and fit 60-minute fire door for enhanced protection', 'each', 350, 1, 1, 6],
    [uuidv4(), 'Internal Doors', 'Barn Style Sliding Door', 'Supply and fit barn style sliding door with track and hardware', 'each', 450, 1, 1, 7],
    [uuidv4(), 'Internal Doors', 'Pocket Sliding Door', 'Supply and fit pocket sliding door system, fully concealed when open', 'each', 520, 1, 1, 8],

    // External Doors
    [uuidv4(), 'External Doors', 'Composite Front Door (Standard)', 'Supply and fit composite front door, energy efficient, high security', 'each', 1200, 1, 1, 1],
    [uuidv4(), 'External Doors', 'Composite Front Door (Premium)', 'Supply and fit premium composite front door with decorative glass and multi-point locking', 'each', 1800, 1, 1, 2],
    [uuidv4(), 'External Doors', 'UPVC External Door', 'Supply and fit UPVC external door, white, multi-point locking', 'each', 850, 1, 1, 3],
    [uuidv4(), 'External Doors', 'Solid Timber External Door', 'Supply and fit solid hardwood external door, hand crafted finish', 'each', 1500, 1, 1, 4],
    [uuidv4(), 'External Doors', 'French Doors (Pair)', 'Supply and fit French door pair, glazed, suitable for garden access', 'pair', 1400, 1, 1, 5],
    [uuidv4(), 'External Doors', 'Stable Door', 'Supply and fit stable door, top and bottom opening independently', 'each', 1350, 1, 1, 6],

    // Bi-fold Doors
    [uuidv4(), 'Bi-fold Doors', 'Timber Bi-fold Doors (2m wide)', 'Supply and fit timber bi-fold doors, 2 metre width, fully glazed', 'set', 2200, 1, 1, 1],
    [uuidv4(), 'Bi-fold Doors', 'Timber Bi-fold Doors (3m wide)', 'Supply and fit timber bi-fold doors, 3 metre width, fully glazed', 'set', 3100, 1, 1, 2],
    [uuidv4(), 'Bi-fold Doors', 'Aluminium Bi-fold Doors (2m wide)', 'Supply and fit aluminium bi-fold doors, 2 metre width, slim frame', 'set', 2800, 1, 1, 3],
    [uuidv4(), 'Bi-fold Doors', 'Aluminium Bi-fold Doors (3m wide)', 'Supply and fit aluminium bi-fold doors, 3 metre width, slim frame', 'set', 3900, 1, 1, 4],
    [uuidv4(), 'Bi-fold Doors', 'UPVC Bi-fold Doors (2m wide)', 'Supply and fit UPVC bi-fold doors, 2 metre width, energy efficient', 'set', 2000, 1, 1, 5],

    // Door Accessories
    [uuidv4(), 'Accessories', 'Door Frame Installation', 'Supply and fit door frame, includes all fixings and finishing', 'each', 120, 1, 1, 1],
    [uuidv4(), 'Accessories', 'Door Liner Kit', 'Supply and fit door liner kit, suits standard door widths', 'each', 85, 1, 1, 2],
    [uuidv4(), 'Accessories', 'Letter Box Fitting', 'Supply and fit letter box, includes cutting and finishing', 'each', 45, 1, 1, 3],
    [uuidv4(), 'Accessories', 'Door Handle Set (Supply & Fit)', 'Supply and fit door handle set, lever on backplate, chrome or satin finish', 'each', 65, 1, 1, 4],
    [uuidv4(), 'Accessories', 'Multipoint Lock Installation', 'Supply and fit multipoint locking system for enhanced security', 'each', 95, 1, 1, 5],
    [uuidv4(), 'Accessories', 'Door Closer (Commercial)', 'Supply and fit overhead door closer, suitable for commercial and fire doors', 'each', 80, 1, 1, 6],
    [uuidv4(), 'Accessories', 'Weather Seal Kit', 'Supply and fit full weather seal kit, draught and water proofing', 'each', 55, 1, 1, 7],

    // Bespoke
    [uuidv4(), 'Bespoke', 'Bespoke Timber Door (Made to Measure)', 'Handcrafted bespoke timber door made to your exact specifications', 'each', 0, 1, 1, 1],
    [uuidv4(), 'Bespoke', 'Custom Paint Finish', 'Professional spray or brush paint finish in any RAL or BS colour', 'each', 120, 1, 1, 2],
    [uuidv4(), 'Bespoke', 'Bespoke Frame & Architrave', 'Custom made frame and architrave to match existing or new design', 'set', 200, 1, 1, 3],
    [uuidv4(), 'Bespoke', 'Door Survey & Measure', 'Free site survey and measure for accurate quotation', 'visit', 0, 0, 1, 4],

    // Labour
    [uuidv4(), 'Labour', 'Carpenter Day Rate', 'Full day carpenter labour rate (8 hours)', 'day', 350, 1, 1, 1],
    [uuidv4(), 'Labour', 'Carpenter Half Day', 'Half day carpenter labour rate (4 hours)', 'half day', 200, 1, 1, 2],
    [uuidv4(), 'Labour', 'Call Out Fee', 'Emergency or out of hours call out fee', 'visit', 65, 1, 1, 3],
  ];

  const insertMany = db.transaction((items: (string | number)[][]) => {
    for (const item of items) {
      insert.run(...item);
    }
  });

  insertMany(items);
}

function seedSampleData(db: Database.Database): void {
  // Sample contacts
  const contactInsert = db.prepare(`
    INSERT INTO contacts (id, name, email, phone, address, company, notes, tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const contacts = [
    [uuidv4(), 'James Thornton', 'james.thornton@email.com', '07700 900123', '14 Oak Avenue, Birmingham, B15 2TT', '', 'Repeat customer, prefers morning appointments', '["VIP","Repeat"]'],
    [uuidv4(), 'Sarah Mitchell', 'sarah.mitchell@gmail.com', '07700 900456', '8 Elm Close, Solihull, B91 3HH', 'Mitchell Developments', 'Developer with multiple properties', '["Developer","Commercial"]'],
    [uuidv4(), 'Robert Clarke', 'rob.clarke@hotmail.com', '07700 900789', '22 Maple Drive, Coventry, CV3 6PR', '', 'Referred by James Thornton', '["Referred"]'],
    [uuidv4(), 'Emma Watson', 'emma.watson@yahoo.co.uk', '07700 900321', '5 Birch Lane, Wolverhampton, WV1 4AB', '', 'Extension project customer', '[]'],
    [uuidv4(), 'David Patel', 'david.patel@business.com', '07700 900654', '100 High Street, Birmingham, B2 5NN', 'Patel Properties Ltd', 'Commercial client with ongoing requirements', '["Commercial","VIP"]'],
  ];

  const contactIds = contacts.map(c => c[0] as string);

  const insertContacts = db.transaction(() => {
    for (const contact of contacts) {
      contactInsert.run(...contact);
    }
  });
  insertContacts();

  // Sample leads
  const leadInsert = db.prepare(`
    INSERT INTO leads (id, name, email, phone, source, status, notes, channel, facebook_ad_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date();
  const leads = [
    [uuidv4(), 'Michael Brown', 'michael.brown@gmail.com', '07800 111222', 'facebook_ad', 'new', 'Enquired about composite front door from Facebook ad', 'whatsapp', 'FB_AD_001', new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString()],
    [uuidv4(), 'Lisa Johnson', 'lisa.j@outlook.com', '07800 333444', 'website', 'contacted', 'Interested in bi-fold doors for extension', 'email', null, new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()],
    [uuidv4(), 'Tom Williams', 'tom.w@email.com', '07800 555666', 'facebook_ad', 'quote_sent', 'Needs 3 internal doors, fire doors for upstairs', 'messenger', 'FB_AD_002', new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString()],
    [uuidv4(), 'Rachel Green', 'rachel.green@gmail.com', '07800 777888', 'referral', 'won', 'Referred by James Thornton - front door replacement', 'phone', null, new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()],
    [uuidv4(), 'Kevin Harris', 'k.harris@yahoo.com', '07800 999000', 'google', 'new', 'Found us on Google, wants survey for bi-fold doors', 'email', null, new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString()],
    [uuidv4(), 'Amanda Foster', 'amanda.foster@icloud.com', '07900 123456', 'facebook_ad', 'contacted', 'Facebook ad lead, interested in sliding barn doors', 'whatsapp', 'FB_AD_003', new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString()],
    [uuidv4(), 'Peter McDonald', 'peter.mc@gmail.com', '07900 234567', 'website', 'lost', 'Went with competitor, price too high', 'email', null, new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()],
  ];

  const insertLeads = db.transaction(() => {
    for (const lead of leads) {
      leadInsert.run(...lead);
    }
  });
  insertLeads();

  // Sample jobs
  const jobInsert = db.prepare(`
    INSERT INTO jobs (id, contact_id, title, description, status, priority, scheduled_date, total_value, notes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const jobs = [
    [uuidv4(), contactIds[0], 'Composite Front Door Installation', 'Supply and fit composite front door, includes frame and hardware', 'scheduled', 'high', tomorrow, 1200, 'Customer requested 8am start', new Date().toISOString()],
    [uuidv4(), contactIds[1], 'Bi-fold Doors - Kitchen Extension', 'Supply and fit 3m aluminium bi-fold doors for new kitchen extension', 'in_progress', 'high', new Date().toISOString().split('T')[0], 3900, 'Ongoing - day 2 of 3', new Date().toISOString()],
    [uuidv4(), contactIds[2], '3x Internal Doors', 'Supply and fit 3 oak veneer internal doors including frames', 'scheduled', 'medium', nextWeek, 720, 'Customer has dogs - close gates', new Date().toISOString()],
    [uuidv4(), contactIds[3], 'Fire Door Upgrade', 'Replace 2 existing doors with FD30 fire doors for building compliance', 'completed', 'urgent', lastWeek, 560, 'Completed, awaiting invoice', new Date().toISOString()],
    [uuidv4(), contactIds[4], 'Commercial Door Installation', 'Supply and fit 5 commercial fire doors with closers for office refurbishment', 'invoiced', 'high', lastWeek, 2150, 'Invoice #INV-2024-001 sent', new Date().toISOString()],
  ];

  const insertJobs = db.transaction(() => {
    for (const job of jobs) {
      jobInsert.run(...job);
    }
  });
  insertJobs();

  // Sample quotes
  const quoteInsert = db.prepare(`
    INSERT INTO quotes (id, contact_id, job_id, quote_number, status, items_json, subtotal, vat, total, notes, valid_until, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const validUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const quoteItems1 = JSON.stringify([
    { id: '1', name: 'Composite Front Door (Premium)', quantity: 1, unit_price: 1800, total: 1800 },
    { id: '2', name: 'Multipoint Lock Installation', quantity: 1, unit_price: 95, total: 95 },
  ]);

  const quoteItems2 = JSON.stringify([
    { id: '1', name: 'Aluminium Bi-fold Doors (3m wide)', quantity: 1, unit_price: 3900, total: 3900 },
    { id: '2', name: 'Door Survey & Measure', quantity: 1, unit_price: 0, total: 0 },
  ]);

  const quotes = [
    [uuidv4(), contactIds[0], null, 'QUO-2024-001', 'sent', quoteItems1, 1895, 379, 2274, 'Includes all hardware and waste removal', validUntil, new Date().toISOString()],
    [uuidv4(), contactIds[1], null, 'QUO-2024-002', 'accepted', quoteItems2, 3900, 780, 4680, 'Price includes delivery and installation', validUntil, new Date().toISOString()],
  ];

  const insertQuotes = db.transaction(() => {
    for (const quote of quotes) {
      quoteInsert.run(...quote);
    }
  });
  insertQuotes();

  // Sample communications
  const commInsert = db.prepare(`
    INSERT INTO communications (id, lead_id, contact_id, channel, direction, message, status, timestamp, metadata_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const comms = [
    [uuidv4(), leads[0][0], null, 'whatsapp', 'inbound', 'Hi, I saw your Facebook ad about composite doors. Could I get a quote?', 'read', new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), '{}'],
    [uuidv4(), leads[0][0], null, 'whatsapp', 'outbound', 'Hi Michael! Thanks for reaching out. We\'d love to help with your front door. Can I arrange a free survey?', 'delivered', new Date(now.getTime() - 1.5 * 60 * 60 * 1000).toISOString(), '{}'],
    [uuidv4(), leads[1][0], null, 'email', 'outbound', 'Dear Lisa, Following your enquiry about bi-fold doors, I\'m attaching our brochure and price guide.', 'sent', new Date(now.getTime() - 23 * 60 * 60 * 1000).toISOString(), '{}'],
    [uuidv4(), leads[2][0], null, 'messenger', 'inbound', 'Yes please send over the quote for the fire doors', 'read', new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), '{}'],
    [uuidv4(), null, contactIds[0], 'email', 'outbound', 'Hi James, please find your quote for the composite front door attached. Valid for 30 days.', 'sent', new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(), '{"quote_number": "QUO-2024-001"}'],
  ];

  const insertComms = db.transaction(() => {
    for (const comm of comms) {
      commInsert.run(...comm);
    }
  });
  insertComms();
}

export default getDb;
