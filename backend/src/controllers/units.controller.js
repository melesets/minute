const db = require('../config/database');
const { logAudit } = require('../utils/audit');

exports.getAllUnits = async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM service_units WHERE is_active = true ORDER BY name ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createUnit = async (req, res) => {
  try {
    const { name, name_am, abbreviation, meeting_frequency, custom_schedule } = req.body;

    const { rows } = await db.query(
      `INSERT INTO service_units (name, name_am, abbreviation, meeting_frequency, custom_schedule)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, name_am, abbreviation, meeting_frequency, custom_schedule]
    );

    await logAudit(req.user.id, 'create', 'service_units', rows[0].id, null, rows[0], req.ip);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await db.query('SELECT * FROM service_units WHERE id = $1', [id]);
    
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Unit not found' });
    
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, name_am, abbreviation, meeting_frequency, custom_schedule, is_active } = req.body;

    const oldUnit = await db.query('SELECT * FROM service_units WHERE id = $1', [id]);
    if (oldUnit.rows.length === 0) return res.status(404).json({ success: false, message: 'Unit not found' });

    const { rows } = await db.query(
      `UPDATE service_units
       SET name = $1, name_am = $2, abbreviation = $3, meeting_frequency = $4, custom_schedule = $5, is_active = $6
       WHERE id = $7
       RETURNING *`,
      [name, name_am, abbreviation, meeting_frequency, custom_schedule, is_active, id]
    );

    await logAudit(req.user.id, 'update', 'service_units', id, oldUnit.rows[0], rows[0], req.ip);

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteUnit = async (req, res) => {
  try {
    const { id } = req.params;

    const oldUnit = await db.query('SELECT * FROM service_units WHERE id = $1', [id]);
    if (oldUnit.rows.length === 0) return res.status(404).json({ success: false, message: 'Unit not found' });

    await db.query('UPDATE service_units SET is_active = false WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'soft_delete', 'service_units', id, oldUnit.rows[0], { is_active: false }, req.ip);

    res.json({ success: true, message: 'Unit deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
