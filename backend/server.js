const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const pool = require('./database');
const app = express();

app.use(cors());
app.use(express.json({ limit: '4mb' }));

const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(hash, 'hex');
  return candidate.length === original.length && crypto.timingSafeEqual(candidate, original);
}
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const user = sessions.get(token);
  if (!user) return res.status(401).json({ message: 'Please log in again.' });
  req.user = user; next();
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Administrator access required.' });
  next();
}
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/api/health', (req, res) => res.json({ message: 'SkillProof API is running.' }));

app.post('/api/register', asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password || password.length < 6)
    return res.status(400).json({ message: 'Enter your name, email and a password of at least 6 characters.' });
  const cleanEmail = email.trim().toLowerCase();
  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [cleanEmail]);
  if (existing.length) return res.status(409).json({ message: 'This email is already registered.' });
  const [result] = await pool.execute('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)',
    [name.trim(), cleanEmail, hashPassword(password)]);
  await pool.execute('INSERT INTO profiles (user_id) VALUES (?)', [result.insertId]);
  res.status(201).json({ message: 'Registration successful. Please log in.' });
}));

app.post('/api/login', asyncRoute(async (req, res) => {
  const [rows] = await pool.execute('SELECT id,name,email,password_hash,role FROM users WHERE email=?',
    [String(req.body.email || '').trim().toLowerCase()]);
  if (!rows.length || !verifyPassword(req.body.password || '', rows[0].password_hash))
    return res.status(401).json({ message: 'Incorrect email or password.' });
  const user = { id: rows[0].id, name: rows[0].name, email: rows[0].email, role: rows[0].role };
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, user);
  res.json({ token, user });
}));
app.post('/api/logout', auth, (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  sessions.delete(token); res.json({ message: 'Logged out.' });
});
app.get('/api/me', auth, (req, res) => res.json({ user: req.user }));

app.get('/api/dashboard', auth, asyncRoute(async (req, res) => {
  const id = req.user.id;
  const counts = {};
  for (const table of ['skills','projects','certificates','verification_requests']) {
    const [[row]] = await pool.execute(`SELECT COUNT(*) AS total FROM ${table} WHERE user_id=?`, [id]);
    counts[table] = row.total;
  }
  res.json({ skills: counts.skills, projects: counts.projects, certificates: counts.certificates, requests: counts.verification_requests });
}));

app.get('/api/profile', auth, asyncRoute(async (req, res) => {
    const [rows] = await pool.execute(
        `SELECT
            u.name,
            u.email,
            p.education,
            p.bio,
            p.contact,
            p.photo,
            (p.user_id IS NOT NULL) AS profileCompleted
         FROM users u
         LEFT JOIN profiles p ON p.user_id = u.id
         WHERE u.id = ?`,
        [req.user.id]
    );

    res.json(rows[0]);
}));

app.put('/api/profile', auth, asyncRoute(async (req, res) => {
    const {
        name,
        education = '',
        bio = '',
        contact = '',
        photo = null
    } = req.body;

    if (!name?.trim()) {
        return res.status(400).json({
            message: 'Name is required.'
        });
    }

    if (
        photo &&
        (
            typeof photo !== 'string' ||
            !/^data:image\/(jpeg|jpg|png|webp);base64,/.test(photo) ||
            photo.length > 3_000_000
        )
    ) {
        return res.status(400).json({
            message: 'Please upload a valid image smaller than 2 MB.'
        });
    }

    await pool.execute(
        'UPDATE users SET name = ? WHERE id = ?',
        [name.trim(), req.user.id]
    );

    await pool.execute(
        `INSERT INTO profiles
            (user_id, education, bio, contact, photo)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            education = VALUES(education),
            bio = VALUES(bio),
            contact = VALUES(contact),
            photo = VALUES(photo)`,
        [req.user.id, education, bio, contact, photo]
    );

    req.user.name = name.trim();

    res.json({
        message: 'Profile saved successfully.'
    });
}));

const resources = {
  skills: { fields:['name','level','category'], required:'name', select:'id,name,level,category' },
  projects: { fields:['title','description','technologies','project_url'], required:'title', select:'id,title,description,technologies,project_url' },
  certificates: { fields:['title','issuer','issue_date','credential_url'], required:'title', select:'id,title,issuer,issue_date,credential_url' }
};
for (const [path,cfg] of Object.entries(resources)) {
  app.get(`/api/${path}`, auth, asyncRoute(async (req,res) => {
    const search = String(req.query.search || '').trim();
    let sql = `SELECT ${cfg.select} FROM ${path} WHERE user_id=?`;
    const params = [req.user.id];
    if (search) {
      sql += ` AND (${cfg.fields.map(f => `${f} LIKE ?`).join(' OR ')})`;
      cfg.fields.forEach(() => params.push(`%${search}%`));
    }
    sql += ' ORDER BY id DESC';
    const [rows] = await pool.execute(sql, params); res.json(rows);
  }));
  app.post(`/api/${path}`, auth, asyncRoute(async (req,res) => {
    if (!req.body[cfg.required]?.toString().trim()) return res.status(400).json({message:`${cfg.required} is required.`});
    const columns = ['user_id',...cfg.fields];
    const values = [req.user.id,...cfg.fields.map(f => req.body[f] ?? '')];
    const [result] = await pool.execute(`INSERT INTO ${path} (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`,values);
    res.status(201).json({id:result.insertId,message:'Record added.'});
  }));
  app.put(`/api/${path}/:id`, auth, asyncRoute(async (req,res) => {
    if (!req.body[cfg.required]?.toString().trim()) return res.status(400).json({message:`${cfg.required} is required.`});
    const values = cfg.fields.map(f => req.body[f] ?? '');
    const [result] = await pool.execute(`UPDATE ${path} SET ${cfg.fields.map(f=>`${f}=?`).join(',')} WHERE id=? AND user_id=?`,
      [...values,req.params.id,req.user.id]);
    if (!result.affectedRows) return res.status(404).json({message:'Record not found.'});
    res.json({message:'Record updated.'});
  }));
  app.delete(`/api/${path}/:id`, auth, asyncRoute(async (req,res) => {
    const [result] = await pool.execute(`DELETE FROM ${path} WHERE id=? AND user_id=?`,[req.params.id,req.user.id]);
    if (!result.affectedRows) return res.status(404).json({message:'Record not found.'});
    res.json({message:'Record deleted.'});
  }));
}

app.get('/api/verification-requests', auth, asyncRoute(async (req,res) => {
  const [rows] = await pool.execute(`SELECT vr.id,vr.status,vr.remarks,vr.created_at,c.title AS certificate_title
    FROM verification_requests vr JOIN certificates c ON c.id=vr.certificate_id
    WHERE vr.user_id=? ORDER BY vr.id DESC`,[req.user.id]);
  res.json(rows);
}));
app.post('/api/verification-requests', auth, asyncRoute(async (req,res) => {
  const [certs] = await pool.execute('SELECT id FROM certificates WHERE id=? AND user_id=?',[req.body.certificate_id,req.user.id]);
  if (!certs.length) return res.status(404).json({message:'Certificate not found.'});
  const [pending] = await pool.execute("SELECT id FROM verification_requests WHERE certificate_id=? AND status='Pending'",[req.body.certificate_id]);
  if (pending.length) return res.status(409).json({message:'A pending request already exists.'});
  await pool.execute('INSERT INTO verification_requests (certificate_id,user_id) VALUES (?,?)',[req.body.certificate_id,req.user.id]);
  res.status(201).json({message:'Verification request submitted.'});
}));

app.get('/api/admin/users', auth, adminOnly, asyncRoute(async (req,res) => {
  const q = `%${String(req.query.search || '').trim()}%`;
  const [rows] = await pool.execute('SELECT id,name,email,role,created_at FROM users WHERE name LIKE ? OR email LIKE ? ORDER BY id DESC',[q,q]);
  res.json(rows);
}));

app.get('/api/admin/users/:id', auth, adminOnly, asyncRoute(async (req, res) => {
    const userId = req.params.id;

    const [[user]] = await pool.execute(
        `SELECT u.id, u.name, u.email, u.role, u.created_at,
                p.education, p.bio, p.contact, p.photo
         FROM users u
         LEFT JOIN profiles p ON p.user_id = u.id
         WHERE u.id = ?`,
        [userId]
    );

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    const [skills] = await pool.execute(
        'SELECT id, name, level, category FROM skills WHERE user_id = ? ORDER BY id DESC',
        [userId]
    );

    const [projects] = await pool.execute(
        'SELECT id, title, description, technologies, project_url FROM projects WHERE user_id = ? ORDER BY id DESC',
        [userId]
    );

    const [certificates] = await pool.execute(
        'SELECT id, title, issuer, issue_date, credential_url FROM certificates WHERE user_id = ? ORDER BY id DESC',
        [userId]
    );

    const [requests] = await pool.execute(
        `SELECT vr.id, vr.status, vr.remarks, vr.created_at,
                c.title AS certificate_title, c.issuer
         FROM verification_requests vr
         JOIN certificates c ON c.id = vr.certificate_id
         WHERE vr.user_id = ?
         ORDER BY vr.id DESC`,
        [userId]
    );

    res.json({
        user,
        skills,
        projects,
        certificates,
        requests
    });
}));

app.get('/api/admin/requests', auth, adminOnly, asyncRoute(async (req,res) => {
  const [rows] = await pool.execute(`SELECT vr.id,vr.status,vr.remarks,vr.created_at,u.name AS user_name,u.email,
    c.title AS certificate_title,c.issuer FROM verification_requests vr
    JOIN users u ON u.id=vr.user_id JOIN certificates c ON c.id=vr.certificate_id ORDER BY vr.id DESC`);
  res.json(rows);
}));
app.put('/api/admin/requests/:id', auth, adminOnly, asyncRoute(async (req,res) => {
  const {status,remarks=''} = req.body;
  if (!['Approved','Rejected'].includes(status)) return res.status(400).json({message:'Choose Approved or Rejected.'});
  const [result] = await pool.execute('UPDATE verification_requests SET status=?,remarks=?,reviewed_at=NOW() WHERE id=?',
    [status,remarks,req.params.id]);
  if (!result.affectedRows) return res.status(404).json({message:'Request not found.'});
  res.json({message:`Request ${status.toLowerCase()}.`});
}));

app.use((err,req,res,next) => {
  console.error(err);
  res.status(500).json({message:'Server error. Check the backend terminal and MySQL connection.'});
});
const port = process.env.PORT || 5000;
app.listen(port,() => console.log(`SkillProof API running at http://localhost:${port}`));
