const prisma = require('../db/prisma');
const PDFDocument = require('pdfkit');
const { toTermLabel } = require('../utils/prismaAdapters');

exports.getReportCardPdf = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { studentId } = req.params;

    // Fetch the active/current academic session for the school
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      include: {
        currentSession: true,
      },
    });

    const sessionId = school?.currentSessionId;
    const term = school?.currentTerm;

    if (!sessionId || !term) {
      return res.status(400).json({ success: false, error: 'No active academic session or term configured' });
    }

    // Fetch student details
    const student = await prisma.student.findFirst({
      where: { id: studentId, schoolId },
      include: { class: true },
    });

    if (!student) {
      return res.status(404).json({ success: false, error: 'Student not found' });
    }

    // Fetch result for the current session/term
    const result = await prisma.result.findFirst({
      where: {
        schoolId,
        studentId,
        sessionId,
        term,
        isApproved: true,
      },
      include: {
        scores: {
          include: {
            subject: true,
          },
        },
      },
    });

    if (!result) {
      return res.status(404).json({ success: false, error: 'No approved results found for this student for the active term' });
    }

    // Create a new PDF document
    const doc = new PDFDocument({ margin: 50 });

    // Stream the PDF to response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=report_card_${student.studentId || student.id}.pdf`);
    doc.pipe(res);

    // School Header
    doc.fillColor('#1e293b')
      .fontSize(22)
      .font('Helvetica-Bold')
      .text(school.name.toUpperCase(), { align: 'center' });
    
    if (school.motto) {
      doc.fontSize(10)
        .font('Helvetica-Oblique')
        .text(`"${school.motto}"`, { align: 'center' })
        .moveDown(0.5);
    }

    if (school.address) {
      doc.fontSize(10)
        .font('Helvetica')
        .text(school.address, { align: 'center' });
    }
    
    doc.moveDown(1.5);

    // Title
    doc.fillColor('#2563eb')
      .fontSize(16)
      .font('Helvetica-Bold')
      .text('OFFICIAL ACADEMIC REPORT CARD', { align: 'center' })
      .moveDown(1);

    // Student & Term Metadata Block
    doc.fillColor('#1e293b');
    const metaY = doc.y;
    doc.fontSize(10).font('Helvetica-Bold').text('STUDENT INFORMATION', 50, metaY);
    doc.font('Helvetica')
      .text(`Name: ${student.firstName} ${student.lastName}`, 50, metaY + 20)
      .text(`Student ID: ${student.studentId || 'N/A'}`, 50, metaY + 35)
      .text(`Class: ${student.class?.name || 'N/A'}`, 50, metaY + 50)
      .text(`Gender: ${student.gender}`, 50, metaY + 65);

    doc.font('Helvetica-Bold').text('ACADEMIC PERIOD', 350, metaY);
    doc.font('Helvetica')
      .text(`Session: ${school.currentSession?.name || 'N/A'}`, 350, metaY + 20)
      .text(`Term: ${toTermLabel(term)}`, 350, metaY + 35)
      .text(`Report Date: ${new Date().toLocaleDateString()}`, 350, metaY + 50);

    doc.moveDown(4.5);
    doc.strokeColor('#cbd5e1').lineWidth(1).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
    doc.moveDown(1.5);

    // Table Header
    const tableHeaderY = doc.y;
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(10);
    doc.text('SUBJECT', 50, tableHeaderY);
    doc.text('C.A. (40)', 250, tableHeaderY, { width: 60, align: 'right' });
    doc.text('EXAM (60)', 320, tableHeaderY, { width: 60, align: 'right' });
    doc.text('TOTAL (100)', 390, tableHeaderY, { width: 70, align: 'right' });
    doc.text('GRADE', 470, tableHeaderY, { width: 60, align: 'right' });

    doc.moveDown(0.5);
    doc.strokeColor('#e2e8f0').lineWidth(0.5).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
    doc.moveDown(0.5);

    // Table Rows
    doc.fillColor('#334155').font('Helvetica').fontSize(10);
    result.scores.forEach(score => {
      const rowY = doc.y;
      doc.text(score.subject?.name || 'N/A', 50, rowY, { width: 180 });
      doc.text(Number(score.ca).toFixed(1), 250, rowY, { width: 60, align: 'right' });
      doc.text(Number(score.exam).toFixed(1), 320, rowY, { width: 60, align: 'right' });
      doc.text(Number(score.total).toFixed(1), 390, rowY, { width: 70, align: 'right' });
      doc.text(score.grade || 'F', 470, rowY, { width: 60, align: 'right' });

      doc.moveDown(0.8);
      doc.strokeColor('#f1f5f9').lineWidth(0.5).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown(0.5);
    });

    doc.moveDown(1.5);

    // Summary Metrics Block
    const summaryY = doc.y;
    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(11);
    doc.text(`Total Score: ${Number(result.totalScore).toFixed(1)}`, 50, summaryY);
    doc.text(`Average Score: ${Number(result.averageScore).toFixed(1)}%`, 220, summaryY);
    if (result.position) {
      doc.text(`Class Position: ${result.position}`, 390, summaryY);
    }

    doc.moveDown(2);
    doc.strokeColor('#cbd5e1').lineWidth(1).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
    doc.moveDown(1.5);

    // Comments Section
    if (result.comment || result.reviewNote) {
      doc.fillColor('#475569').font('Helvetica-Bold').fontSize(10).text("PRINCIPAL / TEACHER'S REMARKS");
      doc.fillColor('#334155').font('Helvetica-Oblique').fontSize(10).text(result.comment || result.reviewNote || 'N/A');
      doc.moveDown(2.5);
    } else {
      doc.moveDown(2);
    }

    // Signatures
    const sigY = doc.y;
    doc.strokeColor('#94a3b8').lineWidth(1).moveTo(50, sigY).lineTo(180, sigY).stroke();
    doc.strokeColor('#94a3b8').lineWidth(1).moveTo(380, sigY).lineTo(510, sigY).stroke();

    doc.fillColor('#475569').font('Helvetica').fontSize(9)
      .text('Class Teacher Signature', 50, sigY + 5)
      .text('Principal Signature / Stamp', 380, sigY + 5);

    doc.end();
  } catch (err) {
    next(err);
  }
};
