const db = require('../config/database');

exports.search = async (req, res) => {
  try {
    const { q, unit_id, date_from, date_to, chairperson_id, meeting_type } = req.query;

    let query = `
      SELECT DISTINCT m.id, m.meeting_type, m.date, m.time_start, m.status, su.name AS unit_name
      FROM meetings m
      JOIN service_units su ON m.service_unit_id = su.id
      LEFT JOIN minute_entries me ON m.id = me.meeting_id
      LEFT JOIN action_items ai ON m.id = ai.meeting_id
      WHERE m.deleted_at IS NULL
    `;
    const params = [];
    let paramCount = 1;

    if (q) {
      query += ` AND (
        me.content ILIKE $${paramCount} OR 
        ai.issue ILIKE $${paramCount} OR 
        ai.issue_am ILIKE $${paramCount} OR
        ai.decision ILIKE $${paramCount} OR
        ai.decision_am ILIKE $${paramCount} OR
        m.meeting_type ILIKE $${paramCount} OR
        m.meeting_type_am ILIKE $${paramCount}
      )`;
      params.push(`%${q}%`);
      paramCount++;
    }

    if (unit_id) {
      query += ` AND m.service_unit_id = $${paramCount++}`;
      params.push(unit_id);
    }
    
    if (date_from) {
      query += ` AND m.date >= $${paramCount++}`;
      params.push(date_from);
    }
    
    if (date_to) {
      query += ` AND m.date <= $${paramCount++}`;
      params.push(date_to);
    }

    if (chairperson_id) {
      query += ` AND m.chairperson_id = $${paramCount++}`;
      params.push(chairperson_id);
    }

    if (meeting_type) {
      query += ` AND m.meeting_type ILIKE $${paramCount++}`;
      params.push(`%${meeting_type}%`);
    }

    query += ' ORDER BY m.date DESC LIMIT 50';

    const { rows } = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
