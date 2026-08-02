const puppeteer = require('puppeteer');

exports.generateMeetingPdf = async (meeting) => {
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Meeting Minutes</title>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700&family=Inter:wght@400;700&display=swap" rel="stylesheet">
      <style>
        body { font-family: 'Noto Sans Ethiopic', 'Inter', 'Times New Roman', serif; margin: 0; padding: 20px; line-height: 1.6; }
        .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
        .header h1 { margin: 0; font-size: 24px; }
        .header h2 { margin: 5px 0 0; font-size: 20px; font-weight: normal; }
        .meta-data { margin-bottom: 20px; font-size: 14px; }
        .meta-data table { width: 100%; border-collapse: collapse; }
        .meta-data td { padding: 4px; }
        .section-title { font-weight: bold; font-size: 16px; margin-top: 20px; border-bottom: 1px solid #000; }
        .minutes-content { margin-top: 10px; font-size: 14px; white-space: pre-wrap; }
        table.action-items { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
        table.action-items th, table.action-items td { border: 1px solid #000; padding: 6px; text-align: left; }
        .signatures { margin-top: 40px; width: 100%; }
        .signature-block { display: inline-block; width: 45%; text-align: center; }
        .signature-img { max-height: 60px; max-width: 150px; display: block; margin: 0 auto; }
        .signature-line { border-top: 1px solid #000; width: 80%; margin: 10px auto 5px; }
        /* Ruled lines for background */
        .ruled-bg {
          background-image: repeating-linear-gradient(transparent, transparent 27px, #ccc 28px);
          background-attachment: local;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>አዳሬ ጠቅላላ ሆስፒታል / Adare General Hospital</h1>
        <h2>የስብሰባ ቃለ ጉባኤ / Meeting Minute Book</h2>
      </div>

      <div class="meta-data">
        <table>
          <tr>
            <td><strong>Unit:</strong> ${meeting.service_unit?.name}</td>
            <td><strong>Date:</strong> ${new Date(meeting.date).toLocaleDateString()}</td>
          </tr>
          <tr>
            <td><strong>Type:</strong> ${meeting.meeting_type}</td>
            <td><strong>Time:</strong> ${meeting.time_start} - ${meeting.time_end}</td>
          </tr>
          <tr>
            <td><strong>Venue:</strong> ${meeting.venue || '-'}</td>
            <td><strong>Page:</strong> ${meeting.page_number || '-'}</td>
          </tr>
        </table>
      </div>

      <div class="section-title">Participants</div>
      <div class="minutes-content">
        ${meeting.participants?.map(p => `${p.name} ${p.is_present ? '' : '(Absent)'}`).join(', ')}
      </div>

      <div class="section-title">Minutes</div>
      <div class="minutes-content ruled-bg">
        ${meeting.minutes?.map(m => `<p>${m.content}</p>`).join('')}
      </div>

      ${meeting.action_items && meeting.action_items.length > 0 ? `
      <div class="section-title">Action Items</div>
      <table class="action-items">
        <tr>
          <th>Issue</th>
          <th>Decision</th>
          <th>Responsible</th>
          <th>Due Date</th>
        </tr>
        ${meeting.action_items.map(a => `
        <tr>
          <td>${a.issue}</td>
          <td>${a.decision}</td>
          <td>${a.responsible_person || '-'}</td>
          <td>${a.due_date ? new Date(a.due_date).toLocaleDateString() : '-'}</td>
        </tr>
        `).join('')}
      </table>
      ` : ''}

      <div class="signatures">
        ${['chairperson', 'secretary'].map(type => {
          const sig = meeting.signatures?.find(s => s.signature_type === type);
          return `
          <div class="signature-block">
            ${sig ? `<img src="${sig.signature_data}" class="signature-img" />` : '<div style="height:60px"></div>'}
            <div class="signature-line"></div>
            <div>${type.charAt(0).toUpperCase() + type.slice(1)}</div>
          </div>
          `;
        }).join('')}
      </div>
    </body>
    </html>
  `;

  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
  const pdfBuffer = await page.pdf({ 
    format: 'A4',
    margin: { top: '20px', right: '20px', bottom: '20px', left: '40px' } // Left margin for binding
  });
  await browser.close();

  return pdfBuffer;
};
