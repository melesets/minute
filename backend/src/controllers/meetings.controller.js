const db = require('../config/database');
const { logAudit } = require('../utils/audit');
const pdfService = require('../services/pdf.service');

exports.getMeetings = async (req, res) => {
  try {
    const { service_unit_id, date_from, date_to, status } = req.query;
    
    let query = 'SELECT * FROM meetings WHERE deleted_at IS NULL';
    const params = [];
    let paramCount = 1;

    if (service_unit_id) {
      query += ` AND service_unit_id = $${paramCount++}`;
      params.push(service_unit_id);
    }
    if (date_from) {
      query += ` AND date >= $${paramCount++}`;
      params.push(date_from);
    }
    if (date_to) {
      query += ` AND date <= $${paramCount++}`;
      params.push(date_to);
    }
    if (status) {
      query += ` AND status = $${paramCount++}`;
      params.push(status);
    }

    query += ' ORDER BY date DESC, time_start DESC';

    const { rows } = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createMeeting = async (req, res) => {
  try {
    const { service_unit_id, meeting_type, meeting_type_am, date, time_start, time_end, venue, venue_am, chairperson_id, secretary_id } = req.body;

    const cleanUuid = (val) => (val && val !== '' && val !== 'null' && val !== 'undefined') ? val : null;

    const { rows } = await db.query(
      `INSERT INTO meetings (service_unit_id, meeting_type, meeting_type_am, date, time_start, time_end, venue, venue_am, chairperson_id, secretary_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [cleanUuid(service_unit_id), meeting_type || 'Meeting', meeting_type_am || null, date, time_start || '09:00', time_end || '10:00', venue || null, venue_am || null, cleanUuid(chairperson_id), cleanUuid(secretary_id), req.user.id]
    );

    await logAudit(req.user.id, 'create', 'meetings', rows[0].id, null, rows[0], req.ip);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMeeting = async (req, res) => {
  try {
    const { id } = req.params;
    
    const { rows } = await db.query('SELECT * FROM meetings WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Meeting not found' });
    
    const meeting = rows[0];

    const participants = await db.query('SELECT * FROM participants WHERE meeting_id = $1', [id]);
    meeting.participants = participants.rows;

    res.json({ success: true, data: meeting });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateMeeting = async (req, res) => {
  try {
    const { id } = req.params;
    const { meeting_type, meeting_type_am, date, time_start, time_end, venue, venue_am, chairperson_id, secretary_id, status, page_number } = req.body;

    const cleanUuid = (val) => (val && val !== '' && val !== 'null' && val !== 'undefined') ? val : null;

    const oldMeeting = await db.query('SELECT * FROM meetings WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldMeeting.rows.length === 0) return res.status(404).json({ success: false, message: 'Meeting not found' });

    const { rows } = await db.query(
      `UPDATE meetings
       SET meeting_type = $1, meeting_type_am = $2, date = $3, time_start = $4, time_end = $5, venue = $6, venue_am = $7, chairperson_id = $8, secretary_id = $9, status = $10, page_number = $11, updated_at = NOW()
       WHERE id = $12
       RETURNING *`,
      [meeting_type || 'Meeting', meeting_type_am || null, date, time_start || '09:00', time_end || '10:00', venue || null, venue_am || null, cleanUuid(chairperson_id), cleanUuid(secretary_id), status || 'draft', page_number || null, id]
    );

    await logAudit(req.user.id, 'update', 'meetings', id, oldMeeting.rows[0], rows[0], req.ip);

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMeeting = async (req, res) => {
  try {
    const { id } = req.params;

    const oldMeeting = await db.query('SELECT * FROM meetings WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (oldMeeting.rows.length === 0) return res.status(404).json({ success: false, message: 'Meeting not found' });

    await db.query('UPDATE meetings SET deleted_at = NOW() WHERE id = $1', [id]);
    
    await logAudit(req.user.id, 'soft_delete', 'meetings', id, oldMeeting.rows[0], { deleted_at: 'NOW()' }, req.ip);

    res.json({ success: true, message: 'Meeting deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateParticipants = async (req, res) => {
  try {
    const { id } = req.params;
    const { participants } = req.body; // Array of { user_id, name, name_am, title, is_present }

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      await client.query('DELETE FROM participants WHERE meeting_id = $1', [id]);
      
      for (const p of participants) {
        await client.query(
          `INSERT INTO participants (meeting_id, user_id, name, name_am, title, is_present)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, p.user_id, p.name, p.name_am, p.title, p.is_present]
        );
      }
      
      await client.query('COMMIT');
      
      await logAudit(req.user.id, 'update_participants', 'meetings', id, null, { participants }, req.ip);
      
      res.json({ success: true, message: 'Participants updated successfully' });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.exportPdf = async (req, res) => {
  try {
    const { id } = req.params;

    // Gather all meeting data
    const meetingRes = await db.query('SELECT * FROM meetings WHERE id = $1 AND deleted_at IS NULL', [id]);
    if (meetingRes.rows.length === 0) return res.status(404).json({ success: false, message: 'Meeting not found' });
    
    const meeting = meetingRes.rows[0];
    
    // Fetch related data
    const unitRes = await db.query('SELECT * FROM service_units WHERE id = $1', [meeting.service_unit_id]);
    meeting.service_unit = unitRes.rows[0];

    const participantsRes = await db.query('SELECT * FROM participants WHERE meeting_id = $1', [id]);
    meeting.participants = participantsRes.rows;

    const minutesRes = await db.query('SELECT * FROM minute_entries WHERE meeting_id = $1 ORDER BY order_index ASC', [id]);
    meeting.minutes = minutesRes.rows;

    const actionsRes = await db.query('SELECT * FROM action_items WHERE meeting_id = $1 ORDER BY order_index ASC', [id]);
    meeting.action_items = actionsRes.rows;

    const sigsRes = await db.query('SELECT * FROM signatures WHERE meeting_id = $1', [id]);
    meeting.signatures = sigsRes.rows;

    const pdfBuffer = await pdfService.generateMeetingPdf(meeting);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="meeting-${meeting.id}.pdf"`,
      'Content-Length': pdfBuffer.length
    });
    
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
