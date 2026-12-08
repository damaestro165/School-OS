const prisma = require('../db/prisma');

const normalizeIds = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value.filter(Boolean) : [value].filter(Boolean);
};

const ensureBelongsToSchool = async (modelName, ids, schoolId, label) => {
  const normalizedIds = normalizeIds(ids);
  if (!normalizedIds.length) return;

  const count = await prisma[modelName].count({
    where: {
      id: { in: normalizedIds },
      schoolId,
    },
  });

  if (count !== normalizedIds.length) {
    const err = new Error(`${label} must belong to the active school`);
    err.statusCode = 400;
    throw err;
  }
};

const ensureClassIds = async (ids, schoolId) => ensureBelongsToSchool('class', ids, schoolId, 'Class');
const ensureSessionIds = async (ids, schoolId) => ensureBelongsToSchool('session', ids, schoolId, 'Session');
const ensureStudentIds = async (ids, schoolId) => ensureBelongsToSchool('student', ids, schoolId, 'Student');
const ensureSubjectIds = async (ids, schoolId) => ensureBelongsToSchool('subject', ids, schoolId, 'Subject');

module.exports = {
  ensureClassIds,
  ensureSessionIds,
  ensureStudentIds,
  ensureSubjectIds,
};
