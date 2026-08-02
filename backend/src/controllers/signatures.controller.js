const db = require('../config/database');
const { logAudit } = require('../utils/audit');

exports.signMeeting = async (req, res) => {
  try {
    const { meeting_id, signature_type, signature_data } = req.body;
    const user_id = req.user.id;

    // Check meeting exists
    const meetingRes = await db.query('SELECT * FROM meetings WHERE id = $1 AND deleted_at IS NULL', [meeting_id]);
    if (meetingRes.rows.length === 0) return res.status(404).json({ success: false, message: 'Meeting not found' });
    
    // Check if valid role to sign
    const meeting = meetingRes.rows[0];
    if (signature_type === 'chairperson' && meeting.chairperson_id !== user_id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only assigned chairperson can sign' });
    }
    if (signature_type === 'secretary' && meeting.secretary_id !== user_id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only assigned secretary can sign' });
    }

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      // Insert signature
      const { rows } = await client.query(
        `INSERT INTO signatures (meeting_id, user_id, signature_type, signature_data)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [meeting_id, user_id, signature_type, signature_data]
      );

      // Check if both signed to update meeting status
      const sigsRes = await client.query('SELECT signature_type FROM signatures WHERE meeting_id = $1', [meeting_id]);
      const sigTypes = sigsRes.rows.map(r => r.signature_type);

      if (sigTypes.includes('chairperson') && sigTypes.includes('secretary')) {
        await client.query("UPDATE meetings SET status = 'signed' WHERE id = $1", [meeting_id]);
      } else {
         await client.query("UPDATE meetings SET status = 'completed' WHERE id = $1 AND status != 'signed'", [meeting_id]);
      }

      await client.query('COMMIT');
      
      await logAudit(user_id, 'sign', 'signatures', rows[0].id, null, rows[0], req.ip);

      res.status(201).json({ success: true, data: rows[0] });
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

exports.getSignatures = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { rows } = await db.query('SELECT * FROM signatures WHERE meeting_id = $1', [meetingId]);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
