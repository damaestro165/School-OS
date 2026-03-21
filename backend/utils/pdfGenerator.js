const PDFDocument = require('pdfkit');

/**
 * Generate a PDF Report Card
 * @param {Object} student - populated student object
 * @param {Object} result - populated result with scores
 * @param {Object} school - school object with branding
 * @returns {Buffer} PDF buffer
 */
const generateReportCard = (student, result, school) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const primaryColor = school.primaryColor || '#FF6B35';

    // ── Header ──────────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 120).fill(primaryColor);

    doc.fillColor('white')
      .fontSize(22)
      .font('Helvetica-Bold')
      .text(school.name, 50, 30, { align: 'center' });

    doc.fontSize(11)
      .font('Helvetica')
      .text(school.motto || '', 50, 60, { align: 'center' });

    doc.fontSize(16)
      .font('Helvetica-Bold')
      .text('STUDENT REPORT CARD', 50, 85, { align: 'center' });

    // ── Student Info ─────────────────────────────────────────────────────────
    doc.fillColor('#1a1a1a').fontSize(11).font('Helvetica');

    const infoY = 140;
    doc.text(`Student Name: ${student.firstName} ${student.middleName || ''} ${student.lastName}`.trim(), 50, infoY);
    doc.text(`Student ID: ${student.studentId}`, 50, infoY + 18);
    doc.text(`Class: ${result.class?.name || '-'}`, 50, infoY + 36);
    doc.text(`Session: ${result.session?.name || '-'}`, 300, infoY);
    doc.text(`Term: ${result.term}`, 300, infoY + 18);
    doc.text(`Position: ${result.position ? `${result.position}` : 'N/A'}`, 300, infoY + 36);

    // ── Divider ──────────────────────────────────────────────────────────────
    doc.moveTo(50, 210).lineTo(545, 210).strokeColor(primaryColor).lineWidth(2).stroke();

    // ── Scores Table ─────────────────────────────────────────────────────────
    const tableTop = 225;
    const colX = { subject: 50, ca: 280, exam: 340, total: 400, grade: 460 };

    // Table header
    doc.fillColor('white').rect(50, tableTop, 495, 22).fill(primaryColor);
    doc.fillColor('white').fontSize(10).font('Helvetica-Bold');
    doc.text('SUBJECT', colX.subject + 5, tableTop + 6);
    doc.text('C.A (40)', colX.ca, tableTop + 6);
    doc.text('EXM (60)', colX.exam, tableTop + 6);
    doc.text('TOTAL', colX.total, tableTop + 6);
    doc.text('GRADE', colX.grade, tableTop + 6);

    // Table rows
    let rowY = tableTop + 24;
    doc.font('Helvetica').fontSize(10);

    result.scores.forEach((score, idx) => {
      const bg = idx % 2 === 0 ? '#f9f9f9' : '#ffffff';
      doc.rect(50, rowY, 495, 20).fill(bg);

      doc.fillColor('#1a1a1a');
      doc.text(score.subject?.name || '-', colX.subject + 5, rowY + 5, { width: 220 });
      doc.text(String(score.ca || 0), colX.ca, rowY + 5);
      doc.text(String(score.exam || 0), colX.exam, rowY + 5);
      doc.text(String(score.total || 0), colX.total, rowY + 5);

      // Grade with color
      const gradeColors = { A: '#10B981', B: '#3B82F6', C: '#F59E0B', D: '#F97316', F: '#EF4444' };
      doc.fillColor(gradeColors[score.grade] || '#1a1a1a')
        .font('Helvetica-Bold')
        .text(score.grade || 'F', colX.grade, rowY + 5);
      doc.font('Helvetica').fillColor('#1a1a1a');

      rowY += 20;
    });

    // ── Summary ──────────────────────────────────────────────────────────────
    doc.moveTo(50, rowY + 10).lineTo(545, rowY + 10).strokeColor('#e0e0e0').lineWidth(1).stroke();

    doc.font('Helvetica-Bold').fontSize(11).fillColor('#1a1a1a');
    doc.text(`Total Score: ${result.totalScore}`, 50, rowY + 20);
    doc.text(`Average Score: ${result.averageScore}%`, 200, rowY + 20);
    doc.text(`Position: ${result.position || 'N/A'}`, 380, rowY + 20);

    // ── Comment ──────────────────────────────────────────────────────────────
    if (result.comment) {
      doc.font('Helvetica').fontSize(10).fillColor('#555');
      doc.text(`Teacher's Comment: ${result.comment}`, 50, rowY + 50);
    }

    // ── Grade Key ────────────────────────────────────────────────────────────
    doc.font('Helvetica').fontSize(9).fillColor('#777');
    doc.text('Grade Key: A = 70-100 | B = 60-69 | C = 50-59 | D = 40-49 | F = 0-39', 50, rowY + 75, { align: 'center' });

    // ── Footer ───────────────────────────────────────────────────────────────
    doc.fontSize(8).fillColor('#aaa').text(
      `Generated on ${new Date().toLocaleDateString()} | ${school.name}`,
      50, doc.page.height - 40,
      { align: 'center' }
    );

    doc.end();
  });
};

module.exports = { generateReportCard };
