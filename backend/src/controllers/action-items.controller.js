const db = require('../config/database');
const { logAudit } = require('../utils/audit');

exports.getActionItemsByMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;
    if (!meetingId || meetingId === '0' || meetingId === 'null') {
      return res.json({ success: true, data: [] });
    }
    const { rows } = await db.query(
      'SELECT * FROM action_items WHERE meeting_id = $1 ORDER BY order_index ASC',
      [meetingId]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createActionItem = async (req, res) => {
  try {
    const { meeting_id, issue, issue_am, decision, decision_am, responsible_person, responsible_person_am, due_date, status, order_index } = req.body;

    const { rows } = await db.query(
      `INSERT INTO action_items (meeting_id, issue, issue_am, decision, decision_am, responsible_person, responsible_person_am, due_date, status, order_index)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [meeting_id, issue, issue_am, decision, decision_am, responsible_person, responsible_person_am, due_date, status || 'pending', order_index || 0]
    );

    await logAudit(req.user.id, 'create', 'action_items', rows[0].id, null, rows[0], req.ip);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateActionItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { issue, issue_am, decision, decision_am, responsible_person, responsible_person_am, due_date, status, order_index } = req.body;

    const oldItem = await db.query('SELECT * FROM action_items WHERE id = $1', [id]);
    if (oldItem.rows.length === 0) return res.status(404).json({ success: false, message: 'Action item not found' });

    const { rows } = await db.query(
      `UPDATE action_items
       SET issue = $1, issue_am = $2, decision = $3, decision_am = $4, responsible_person = $5, responsible_person_am = $6, due_date = $7, status = $8, order_index = $9, updated_at = NOW()
       WHERE id = $10
       RETURNING *`,
      [issue, issue_am, decision, decision_am, responsible_person, responsible_person_am, due_date, status, order_index, id]
    );

    await logAudit(req.user.id, 'update', 'action_items', id, oldItem.rows[0], rows[0], req.ip);

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteActionItem = async (req, res) => {
  try {
    const { id } = req.params;

    const oldItem = await db.query('SELECT * FROM action_items WHERE id = $1', [id]);
    if (oldItem.rows.length === 0) return res.status(404).json({ success: false, message: 'Action item not found' });

    await db.query('DELETE FROM action_items WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'delete', 'action_items', id, oldItem.rows[0], null, req.ip);

    res.json({ success: true, message: 'Action item deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
