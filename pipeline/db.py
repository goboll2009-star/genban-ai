#!/usr/bin/env python3
"""
CRM database — SQLite backend for the automated pipeline.
Tracks every lead through discovery → enrichment → outreach → follow-up → close.
"""
import sqlite3, json, os, hashlib
from datetime import datetime, timedelta
from contextlib import contextmanager

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "leads.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hash TEXT UNIQUE NOT NULL,           -- domain + product hash for dedup
    company TEXT,
    website TEXT,
    domain TEXT,
    country TEXT,
    product_line TEXT,                   -- which of your product lines matched
    source_query TEXT,                   -- search query that found them
    source_engine TEXT,                  -- ddg / google
    discovered_at TEXT,                  -- ISO datetime
    emails TEXT,                         -- JSON array of found emails
    phones TEXT,                         -- JSON array of found phones
    contact_name TEXT,                   -- decision maker name
    contact_title TEXT,                  -- job title
    contact_linkedin TEXT,               -- LinkedIn URL
    grade TEXT,                          -- A / B / C
    score INTEGER DEFAULT 0,             -- 0-100
    status TEXT DEFAULT 'new',           -- new / enriched / drafted / sent / replied / archived
    last_action TEXT,
    last_action_at TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL,
    email_to TEXT,
    email_from TEXT,
    subject TEXT,
    body TEXT,
    template_used TEXT,
    status TEXT DEFAULT 'draft',         -- draft / sent / bounced / opened / replied
    sent_at TEXT,
    replied_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (lead_id) REFERENCES leads(id)
);

CREATE TABLE IF NOT EXISTS follow_ups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL,
    email_id INTEGER,
    sequence_num INTEGER DEFAULT 1,      -- 1, 2, 3
    scheduled_at TEXT,                   -- when to send
    status TEXT DEFAULT 'pending',       -- pending / sent / cancelled
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (lead_id) REFERENCES leads(id),
    FOREIGN KEY (email_id) REFERENCES emails(id)
);

CREATE TABLE IF NOT EXISTS pipeline_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT,
    finished_at TEXT,
    products_searched INTEGER,
    leads_discovered INTEGER,
    leads_enriched INTEGER,
    emails_drafted INTEGER,
    emails_sent INTEGER,
    status TEXT DEFAULT 'running',
    log_file TEXT
);


CREATE TABLE IF NOT EXISTS quality_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER,
    email_id INTEGER,
    dimension TEXT,              -- 'product_match', 'spam_risk', 'company_quality'
    score REAL,                  -- 0.0-1.0
    reason TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (lead_id) REFERENCES leads(id),
    FOREIGN KEY (email_id) REFERENCES emails(id)
);

CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER,
    email_id INTEGER,
    feedback_type TEXT,          -- 'replied', 'bounced', 'interested', 'not_interested', 'spam_report'
    reply_text TEXT,             -- actual reply content for analysis
    reply_sentiment TEXT,        -- 'positive', 'neutral', 'negative'
    what_worked TEXT,            -- LLM analysis: what worked in this case
    learnings TEXT,              -- JSON: key learnings to apply
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (lead_id) REFERENCES leads(id),
    FOREIGN KEY (email_id) REFERENCES emails(id)
);

CREATE TABLE IF NOT EXISTS strategy_profile (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_key TEXT UNIQUE,     -- 'targeting', 'email_style', 'timing', 'industries'
    profile_data TEXT,           -- JSON: accumulated learnings
    confidence REAL DEFAULT 0.5, -- 0.0-1.0: how confident we are in this strategy
    sample_count INTEGER DEFAULT 0,
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_quality_lead ON quality_scores(lead_id);
CREATE INDEX IF NOT EXISTS idx_feedback_lead ON feedback(lead_id);
CREATE INDEX IF NOT EXISTS idx_feedback_type ON feedback(feedback_type);

CREATE INDEX IF NOT EXISTS idx_leads_hash ON leads(hash);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_grade ON leads(grade);
CREATE INDEX IF NOT EXISTS idx_leads_product ON leads(product_line);
CREATE INDEX IF NOT EXISTS idx_emails_lead ON emails(lead_id);
CREATE INDEX IF NOT EXISTS idx_followups_lead ON follow_ups(lead_id);
CREATE INDEX IF NOT EXISTS idx_followups_scheduled ON follow_ups(scheduled_at);
"""

@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = lambda c, r: {col[0]: r[idx] for idx, col in enumerate(c.description)}
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()

def init_db():
    with get_db() as conn:
        conn.executescript(SCHEMA)

def lead_hash(domain, product_line):
    """Generate a unique hash for deduplication."""
    return hashlib.md5(f"{domain}:{product_line}".encode()).hexdigest()

def lead_exists(domain, product_line):
    with get_db() as conn:
        h = lead_hash(domain, product_line)
        return conn.execute("SELECT 1 FROM leads WHERE hash=?", (h,)).fetchone() is not None

def insert_lead(data):
    """Insert a new lead. Returns lead id or None if duplicate."""
    h = lead_hash(data['domain'], data['product_line'])
    with get_db() as conn:
        try:
            cur = conn.execute("""
                INSERT INTO leads (hash, company, website, domain, country, product_line,
                    source_query, source_engine, discovered_at, emails, phones, grade, score, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                h,
                data.get('company', ''),
                data.get('website', ''),
                data['domain'],
                data.get('country', ''),
                data['product_line'],
                data.get('source_query', ''),
                data.get('source_engine', 'ddg'),
                datetime.now().isoformat(),
                json.dumps(data.get('emails', [])),
                json.dumps(data.get('phones', [])),
                data.get('grade', 'C'),
                data.get('score', 0),
                'new'
            ))
            return cur.lastrowid
        except sqlite3.IntegrityError:
            return None

def update_lead_enrichment(lead_id, data):
    with get_db() as conn:
        conn.execute("""
            UPDATE leads SET 
                contact_name=?, contact_title=?, contact_linkedin=?,
                emails=?, phones=?, grade=?, score=?, status='enriched',
                last_action='enriched', last_action_at=?, updated_at=datetime('now')
            WHERE id=?
        """, (
            data.get('contact_name', ''),
            data.get('contact_title', ''),
            data.get('contact_linkedin', ''),
            json.dumps(data.get('emails', [])),
            json.dumps(data.get('phones', [])),
            data.get('grade', 'C'),
            data.get('score', 0),
            datetime.now().isoformat(),
            lead_id
        ))

def insert_email(lead_id, email_to, email_from, subject, body, template_used):
    with get_db() as conn:
        cur = conn.execute("""
            INSERT INTO emails (lead_id, email_to, email_from, subject, body, template_used)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (lead_id, email_to, email_from, subject, body, template_used))
        conn.execute("""
            UPDATE leads SET status='drafted', last_action='email_drafted',
            last_action_at=datetime('now'), updated_at=datetime('now')
            WHERE id=?
        """, (lead_id,))
        return cur.lastrowid

def mark_email_sent(email_id):
    with get_db() as conn:
        conn.execute("""
            UPDATE emails SET status='sent', sent_at=datetime('now') WHERE id=?
        """, (email_id,))
        email = conn.execute("SELECT lead_id FROM emails WHERE id=?", (email_id,)).fetchone()
        if email:
            conn.execute("""
                UPDATE leads SET status='sent', last_action='email_sent',
                last_action_at=datetime('now'), updated_at=datetime('now')
                WHERE id=?
            """, (email['lead_id'],))

def schedule_follow_up(lead_id, email_id, days_from_now, seq_num):
    scheduled = (datetime.now() + timedelta(days=days_from_now)).isoformat()
    with get_db() as conn:
        conn.execute("""
            INSERT INTO follow_ups (lead_id, email_id, sequence_num, scheduled_at)
            VALUES (?, ?, ?, ?)
        """, (lead_id, email_id, seq_num, scheduled))

def get_due_follow_ups():
    with get_db() as conn:
        now = datetime.now().isoformat()
        return conn.execute("""
            SELECT f.*, l.company, l.domain, l.product_line, e.email_to
            FROM follow_ups f
            JOIN leads l ON f.lead_id = l.id
            LEFT JOIN emails e ON f.email_id = e.id
            WHERE f.status='pending' AND f.scheduled_at <= ?
            ORDER BY f.scheduled_at
        """, (now,)).fetchall()

def get_new_leads(limit=50):
    with get_db() as conn:
        return conn.execute("""
            SELECT * FROM leads WHERE status='new' 
            ORDER BY score DESC, discovered_at DESC LIMIT ?
        """, (limit,)).fetchall()

def get_leads_needing_follow_up():
    with get_db() as conn:
        return conn.execute("""
            SELECT l.* FROM leads l
            WHERE l.status='sent' 
            AND l.id NOT IN (SELECT lead_id FROM follow_ups WHERE status='sent')
            ORDER BY l.last_action_at
        """).fetchall()

def get_today_stats():
    today = datetime.now().strftime("%Y-%m-%d")
    with get_db() as conn:
        discovered = conn.execute(
            "SELECT COUNT(*) as n FROM leads WHERE date(discovered_at)=?", (today,)
        ).fetchone()['n']
        enriched = conn.execute(
            "SELECT COUNT(*) as n FROM leads WHERE status='enriched' AND date(last_action_at)=?", (today,)
        ).fetchone()['n']
        drafted = conn.execute(
            "SELECT COUNT(*) as n FROM emails WHERE status='draft' AND date(created_at)=?", (today,)
        ).fetchone()['n']
        sent = conn.execute(
            "SELECT COUNT(*) as n FROM emails WHERE status='sent' AND date(sent_at)=?", (today,)
        ).fetchone()['n']
        total = conn.execute("SELECT COUNT(*) as n FROM leads WHERE status!='archived'").fetchone()['n']
        replied = conn.execute(
            "SELECT COUNT(*) as n FROM emails WHERE status='replied'"
        ).fetchone()['n']
        return {
            'discovered': discovered, 'enriched': enriched,
            'drafted': drafted, 'sent': sent,
            'total_active': total, 'total_replied': replied
        }

def start_pipeline_run(products_count):
    with get_db() as conn:
        cur = conn.execute("""
            INSERT INTO pipeline_runs (started_at, products_searched, status)
            VALUES (?, ?, 'running')
        """, (datetime.now().isoformat(), products_count))
        return cur.lastrowid

def finish_pipeline_run(run_id, stats):
    with get_db() as conn:
        conn.execute("""
            UPDATE pipeline_runs SET 
                finished_at=?, leads_discovered=?, leads_enriched=?,
                emails_drafted=?, emails_sent=?, status='completed'
            WHERE id=?
        """, (
            datetime.now().isoformat(),
            stats.get('discovered', 0),
            stats.get('enriched', 0),
            stats.get('drafted', 0),
            stats.get('sent', 0),
            run_id
        ))

def archive_cold_leads():
    """Archive leads with no reply after 30 days."""
    with get_db() as conn:
        cutoff = (datetime.now() - timedelta(days=30)).isoformat()
        conn.execute("""
            UPDATE leads SET status='archived', notes='Auto-archived: 30 days no reply',
            updated_at=datetime('now')
            WHERE status IN ('sent', 'drafted') AND last_action_at < ?
        """, (cutoff,))


def record_quality_score(lead_id, email_id, dimension, score, reason=""):
    """Record a quality score for a lead or email."""
    with get_db() as conn:
        conn.execute("""
            INSERT INTO quality_scores (lead_id, email_id, dimension, score, reason)
            VALUES (?, ?, ?, ?, ?)
        """, (lead_id, email_id, dimension, score, reason))

def record_feedback(lead_id, email_id, feedback_type, reply_text="", reply_sentiment="", what_worked="", learnings=None):
    """Record customer feedback for learning."""
    with get_db() as conn:
        conn.execute("""
            INSERT INTO feedback (lead_id, email_id, feedback_type, reply_text, reply_sentiment, what_worked, learnings)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (lead_id, email_id, feedback_type, reply_text, reply_sentiment, what_worked, json.dumps(learnings or {})))

def get_positive_feedback(limit=20):
    """Get all positive/interested feedback for strategy learning."""
    with get_db() as conn:
        return conn.execute("""
            SELECT f.*, l.company, l.domain, l.country, l.product_line,
                   e.subject, e.body, e.template_used
            FROM feedback f
            JOIN leads l ON f.lead_id = l.id
            LEFT JOIN emails e ON f.email_id = e.id
            WHERE f.feedback_type IN ('replied', 'interested')
            ORDER BY f.created_at DESC LIMIT ?
        """, (limit,)).fetchall()

def get_strategy_profile(profile_key):
    """Get accumulated strategy learnings."""
    with get_db() as conn:
        row = conn.execute("""
            SELECT * FROM strategy_profile WHERE profile_key=?
        """, (profile_key,)).fetchone()
        if row:
            row['profile_data'] = json.loads(row['profile_data']) if isinstance(row['profile_data'], str) else row['profile_data']
        return row

def update_strategy_profile(profile_key, profile_data, confidence_delta=0.0, increment_samples=True):
    """Update strategy profile with new learnings."""
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM strategy_profile WHERE profile_key=?", (profile_key,)
        ).fetchone()
        if existing:
            new_conf = min(1.0, max(0.1, existing['confidence'] + confidence_delta))
            new_count = existing['sample_count'] + (1 if increment_samples else 0)
            conn.execute("""
                UPDATE strategy_profile SET profile_data=?, confidence=?, sample_count=?,
                updated_at=datetime('now') WHERE profile_key=?
            """, (json.dumps(profile_data), new_conf, new_count, profile_key))
        else:
            conn.execute("""
                INSERT INTO strategy_profile (profile_key, profile_data, confidence, sample_count)
                VALUES (?, ?, ?, ?)
            """, (profile_key, json.dumps(profile_data), 0.5, 1))

def get_replied_leads(limit=20):
    """Get leads that have received replies, for analysis."""
    with get_db() as conn:
        return conn.execute("""
            SELECT l.*, e.subject as email_subject, e.body as email_body, e.sent_at,
                   f.reply_text, f.reply_sentiment, f.what_worked
            FROM leads l
            JOIN emails e ON l.id = e.lead_id
            LEFT JOIN feedback f ON e.id = f.email_id
            WHERE e.status IN ('replied', 'opened')
            ORDER BY e.replied_at DESC LIMIT ?
        """, (limit,)).fetchall()


def get_all_contacted_domains():
    """Get all domains that have been contacted or are in pipeline."""
    with get_db() as conn:
        rows = conn.execute("""
            SELECT DISTINCT domain FROM leads 
            WHERE status IN ('enriched', 'drafted', 'sent', 'replied')
            AND domain IS NOT NULL AND domain != ''
        """).fetchall()
        return set(r['domain'] for r in rows)

def get_all_contacted_companies():
    """Get all company names that have been contacted."""
    with get_db() as conn:
        rows = conn.execute("""
            SELECT DISTINCT company, domain FROM leads 
            WHERE status IN ('enriched', 'drafted', 'sent', 'replied')
            AND company IS NOT NULL AND company != ''
        """).fetchall()
        return [(r['company'], r['domain']) for r in rows]

def is_domain_blocked(domain):
    """Check if domain is on any blocklist (bounced, spam reported, unsubscribed)."""
    with get_db() as conn:
        # Check for hard bounces or spam reports
        blocked = conn.execute("""
            SELECT 1 FROM feedback f
            JOIN leads l ON f.lead_id = l.id
            WHERE l.domain=? AND f.feedback_type IN ('spam_report')
            LIMIT 1
        """, (domain,)).fetchone()
        if blocked:
            return True, 'spam_reported'
        
        # Check for bounced emails
        bounced = conn.execute("""
            SELECT 1 FROM emails WHERE email_to LIKE ? AND status='bounced' LIMIT 1
        """, (f'%@{domain}',)).fetchone()
        if bounced:
            return True, 'bounced'
    
    return False, None

def is_recently_contacted(domain, days=90):
    """Check if domain was contacted within last N days."""
    with get_db() as conn:
        cutoff = (datetime.now() - timedelta(days=days)).isoformat()
        recent = conn.execute("""
            SELECT 1 FROM leads 
            WHERE domain=? AND status IN ('sent', 'replied') 
            AND last_action_at > ? LIMIT 1
        """, (domain, cutoff)).fetchone()
        return recent is not None

def get_duplicate_candidates(company_name, domain):
    """Find potential duplicate leads with similar company names or domains."""
    import re
    with get_db() as conn:
        # Normalize company name for comparison
        clean = re.sub(r'[^a-z0-9]', '', (company_name or '').lower())[:30]
        if not clean or len(clean) < 4:
            return []
        
        all_leads = conn.execute("""
            SELECT id, company, domain, status FROM leads 
            WHERE status NOT IN ('archived')
        """).fetchall()
        
        dupes = []
        for l in all_leads:
            l_clean = re.sub(r'[^a-z0-9]', '', (l['company'] or '').lower())[:30]
            # Same normalized company name
            if l_clean and clean and (l_clean == clean or l_clean in clean or clean in l_clean):
                dupes.append(dict(l))
            # Same root domain (strip www/shop/store prefixes)
            elif domain and l['domain']:
                d1 = domain.replace('www.', '').replace('shop.', '').replace('store.', '')
                d2 = l['domain'].replace('www.', '').replace('shop.', '').replace('store.', '')
                if d1 == d2:
                    dupes.append(dict(l))
        
        return dupes

if __name__ == "__main__":
    init_db()
    print(f"Database initialized: {DB_PATH}")
