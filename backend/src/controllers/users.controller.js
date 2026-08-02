const db = require('../config/database');
const bcrypt = require('bcryptjs');
const { logAudit } = require('../utils/audit');

exports.getAllUsers = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT id, username, email, full_name, full_name_am, role, service_unit_id, is_active, created_at
      FROM users
      ORDER BY created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { username, email, password, full_name, full_name_am, role, service_unit_id } = req.body;

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const { rows } = await db.query(
      `INSERT INTO users (username, email, password_hash, full_name, full_name_am, role, service_unit_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, username, email, full_name, role`,
      [username, email, password_hash, full_name, full_name_am, role, service_unit_id]
    );

    const newUser = rows[0];
    await logAudit(req.user.id, 'create', 'users', newUser.id, null, newUser, req.ip);

    res.status(201).json({ success: true, data: newUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Only admins or the user themselves can view their full details
    if (req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const { rows } = await db.query(
      'SELECT id, username, email, full_name, full_name_am, role, service_unit_id, is_active FROM users WHERE id = $1',
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
    
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, full_name_am, role, service_unit_id, is_active } = req.body;

    const oldUser = await db.query('SELECT * FROM users WHERE id = $1', [id]);
    if (oldUser.rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });

    const { rows } = await db.query(
      `UPDATE users
       SET full_name = $1, full_name_am = $2, role = $3, service_unit_id = $4, is_active = $5, updated_at = NOW()
       WHERE id = $6
       RETURNING id, username, full_name, role`,
      [full_name, full_name_am, role, service_unit_id, is_active, id]
    );

    await logAudit(req.user.id, 'update', 'users', id, oldUser.rows[0], rows[0], req.ip);

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const oldUser = await db.query('SELECT * FROM users WHERE id = $1', [id]);
    if (oldUser.rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });

    await db.query('UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'soft_delete', 'users', id, oldUser.rows[0], { is_active: false }, req.ip);

    res.json({ success: true, message: 'User deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
