const db = require('../config/database');
const { logAudit } = require('../utils/audit');

exports.getMinutesByMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    if (!meetingId || meetingId === '0' || meetingId === 'null') {
      return res.json({ success: true, data: [] });
    }
    const { rows } = await db.query(
      'SELECT * FROM minute_entries WHERE meeting_id = $1 ORDER BY order_index ASC, created_at ASC',
      [meetingId]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createMinuteEntry = async (req, res) => {
  try {
    const { meeting_id, content, order_index } = req.body;

    const { rows } = await db.query(
      `INSERT INTO minute_entries (meeting_id, content, order_index)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [meeting_id, content, order_index || 0]
    );

    await logAudit(req.user.id, 'create', 'minute_entries', rows[0].id, null, rows[0], req.ip);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateMinuteEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, order_index } = req.body;

    const oldEntry = await db.query('SELECT * FROM minute_entries WHERE id = $1', [id]);
    if (oldEntry.rows.length === 0) return res.status(404).json({ success: false, message: 'Minute entry not found' });

    const { rows } = await db.query(
      `UPDATE minute_entries
       SET content = $1, order_index = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [content, order_index, id]
    );

    await logAudit(req.user.id, 'update', 'minute_entries', id, oldEntry.rows[0], rows[0], req.ip);

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMinuteEntry = async (req, res) => {
  try {
    const { id } = req.params;

    const oldEntry = await db.query('SELECT * FROM minute_entries WHERE id = $1', [id]);
    if (oldEntry.rows.length === 0) return res.status(404).json({ success: false, message: 'Minute entry not found' });

    await db.query('DELETE FROM minute_entries WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'delete', 'minute_entries', id, oldEntry.rows[0], null, req.ip);

    res.json({ success: true, message: 'Minute entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
