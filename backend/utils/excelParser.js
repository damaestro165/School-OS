const xlsx = require('xlsx');

/**
 * Parse Excel buffer into array of student objects
 * Expected columns: firstName, lastName, middleName, gender, class, dateOfBirth,
 *                   parentName, parentPhone, parentEmail
 * @param {Buffer} buffer
 * @returns {Array} students array
 */
const parseStudentExcel = (buffer) => {
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

  return rows.map((row) => ({
    firstName: (row.firstName || row['First Name'] || '').toString().trim(),
    lastName: (row.lastName || row['Last Name'] || '').toString().trim(),
    middleName: (row.middleName || row['Middle Name'] || '').toString().trim(),
    gender: (row.gender || row['Gender'] || 'Male').toString().trim(),
    dateOfBirth: row.dateOfBirth || row['Date of Birth'] || null,
    parentName: (row.parentName || row['Parent Name'] || '').toString().trim(),
    parentPhone: (row.parentPhone || row['Parent Phone'] || '').toString().trim(),
    parentEmail: (row.parentEmail || row['Parent Email'] || '').toString().trim(),
    parentAddress: (row.parentAddress || row['Parent Address'] || '').toString().trim(),
  }));
};

/**
 * Generate a sample Excel template buffer for download
 */
const generateStudentTemplate = () => {
  const wb = xlsx.utils.book_new();
  const headers = [
    { firstName: 'John', lastName: 'Doe', middleName: 'A', gender: 'Male',
      dateOfBirth: '2010-01-15', parentName: 'James Doe', parentPhone: '08012345678',
      parentEmail: 'james@example.com', parentAddress: '1 Main Street' },
  ];
  const ws = xlsx.utils.json_to_sheet(headers);
  xlsx.utils.book_append_sheet(wb, ws, 'Students');
  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
};

module.exports = { parseStudentExcel, generateStudentTemplate };
