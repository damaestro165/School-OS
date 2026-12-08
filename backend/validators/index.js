const { body, param } = require('express-validator');

const idParam = (name = 'id', label = 'ID') =>
  param(name).trim().notEmpty().withMessage(`${label} is required`);

const optionalEmail = (field, label) =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .isEmail()
    .withMessage(`${label} must be a valid email address`)
    .normalizeEmail();

const optionalPhone = (field, label) =>
  body(field)
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage(`${label} must be between 7 and 20 characters`);

const allowedTerms = ['First Term', 'Second Term', 'Third Term'];
const allowedGenders = ['Male', 'Female'];
const allowedStudentStatuses = ['active', 'graduated', 'withdrawn'];
const allowedStaffRoles = ['teacher', 'admin', 'accountant'];
const allowedStaffStatuses = ['active', 'on_leave', 'terminated'];
const allowedPaymentMethods = ['Cash', 'Bank Transfer', 'POS', 'Cheque'];
const allowedAnnouncementPriorities = ['general', 'important', 'urgent'];
const allowedAnnouncementAudiences = ['all', 'staff', 'students'];
const allowedClassLevels = ['Nursery', 'Primary', 'Junior Secondary', 'Senior Secondary'];
const allowedWebsiteTemplates = ['classic', 'modern', 'community'];
const allowedWebsiteStatuses = ['draft', 'published'];
const allowedWebsitePurposes = ['general', 'hero', 'gallery', 'principal', 'blog', 'page'];

const isAcademicSessionName = (value = '') => {
  const session = String(value).trim();
  if (!/^\d{4}\/\d{4}$/.test(session)) return false;
  const [start, end] = session.split('/').map(Number);
  return end === start + 1;
};

const authValidators = {
  login: [
    body('identifier').optional({ values: 'falsy' }).trim(),
    body('email').optional({ values: 'falsy' }).trim(),
    body('password').isString().trim().notEmpty().withMessage('Password is required'),
    body().custom((value) => {
      if (!value?.identifier && !value?.email) {
        throw new Error('Email or student ID is required');
      }
      return true;
    }),
  ],
  changePassword: [
    body('currentPassword').isString().trim().notEmpty().withMessage('Current password is required'),
    body('newPassword').isString().isLength({ min: 6 }).withMessage('New password must be at least 6 characters long'),
  ],
};

const setupValidators = {
  checkSubdomain: [
    param('subdomain')
      .trim()
      .isLength({ min: 3 })
      .withMessage('Subdomain must be at least 3 characters long')
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Subdomain may only contain lowercase letters, numbers, and hyphens'),
  ],
  registerSchool: [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').trim().isEmail().withMessage('Admin email must be valid').normalizeEmail(),
    body('phone').optional({ values: 'falsy' }).trim(),
    body('password').isString().isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('schoolName').trim().notEmpty().withMessage('School name is required'),
    body('subdomain')
      .trim()
      .isLength({ min: 3 })
      .withMessage('Subdomain must be at least 3 characters long')
      .matches(/^[a-z0-9-]+$/)
      .withMessage('Subdomain may only contain lowercase letters, numbers, and hyphens'),
    optionalEmail('schoolEmail', 'School email'),
    body('customDomain')
      .optional({ values: 'falsy' })
      .trim()
      .matches(/^[a-z0-9.-]+\.[a-z]{2,}$/i)
      .withMessage('Custom domain must be a valid domain name'),
  ],
  updateBranding: [
    body('primaryColor').optional({ values: 'falsy' }).trim().matches(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i).withMessage('Primary color must be a valid hex color'),
    body('secondaryColor').optional({ values: 'falsy' }).trim().matches(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i).withMessage('Secondary color must be a valid hex color'),
    body('motto').optional({ values: 'falsy' }).trim().isLength({ max: 160 }).withMessage('Motto must be 160 characters or fewer'),
  ],
  configureAcademic: [
    body('sessionName').optional({ values: 'falsy' }).trim(),
    body('sessionName').optional({ values: 'falsy' }).custom((value) => {
      if (!isAcademicSessionName(value)) throw new Error('Academic session must use yyyy/yyyy format, for example 2026/2027');
      return true;
    }),
    body('currentTerm').optional({ values: 'falsy' }).isIn(allowedTerms).withMessage('Current term is invalid'),
    body('classes').optional().isArray().withMessage('Classes must be an array'),
    body('classes.*.name').optional().trim().notEmpty().withMessage('Each class must have a name'),
    body('classes.*.level').optional().isIn(allowedClassLevels).withMessage('Each class level must be valid'),
    body('subjects').optional().isArray().withMessage('Subjects must be an array'),
    body('subjects.*').optional().trim().notEmpty().withMessage('Each subject must be a non-empty string'),
  ],
};

const studentValidators = {
  create: [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('middleName').optional({ values: 'falsy' }).trim(),
    body('class').trim().notEmpty().withMessage('Class is required'),
    body('gender').isIn(allowedGenders).withMessage('Gender must be Male or Female'),
    body('status').optional({ values: 'falsy' }).isIn(allowedStudentStatuses).withMessage('Student status is invalid'),
    body('dateOfBirth').optional({ values: 'falsy' }).isISO8601().withMessage('Date of birth must be a valid date'),
    body('admissionDate').optional({ values: 'falsy' }).isISO8601().withMessage('Admission date must be a valid date'),
    body('parentName').optional({ values: 'falsy' }).trim(),
    optionalPhone('parentPhone', 'Parent phone'),
    optionalEmail('parentEmail', 'Parent email'),
    body('parentAddress').optional({ values: 'falsy' }).trim(),
  ],
  update: [
    idParam('id', 'Student ID'),
    body('firstName').optional({ values: 'falsy' }).trim().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional({ values: 'falsy' }).trim().notEmpty().withMessage('Last name cannot be empty'),
    body('middleName').optional().trim(),
    body('class').optional({ values: 'falsy' }).trim().notEmpty().withMessage('Class is invalid'),
    body('gender').optional({ values: 'falsy' }).isIn(allowedGenders).withMessage('Gender must be Male or Female'),
    body('status').optional({ values: 'falsy' }).isIn(allowedStudentStatuses).withMessage('Student status is invalid'),
    body('dateOfBirth').optional({ values: 'falsy' }).isISO8601().withMessage('Date of birth must be a valid date'),
    body('admissionDate').optional({ values: 'falsy' }).isISO8601().withMessage('Admission date must be a valid date'),
    optionalPhone('parentPhone', 'Parent phone'),
    optionalEmail('parentEmail', 'Parent email'),
  ],
  bulkImport: [body('classId').trim().notEmpty().withMessage('Class ID is required')],
  studentParam: [idParam('id', 'Student ID')],
};

const teacherValidators = {
  create: [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').trim().isEmail().withMessage('Email must be valid').normalizeEmail(),
    optionalPhone('phone', 'Phone number'),
    body('password').optional({ values: 'falsy' }).isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('role').optional({ values: 'falsy' }).isIn(allowedStaffRoles).withMessage('Staff role is invalid'),
    body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Department must be 80 characters or fewer'),
    body('staffCategory').optional({ values: 'falsy' }).trim().isLength({ max: 60 }).withMessage('Staff category must be 60 characters or fewer'),
    body('subjects').optional().isArray().withMessage('Subjects must be an array'),
    body('assignedClasses').optional().isArray().withMessage('Assigned classes must be an array'),
    body('classTeacherClasses').optional().isArray().withMessage('Class teacher classes must be an array'),
    body('permissions').optional().isArray().withMessage('Permissions must be an array'),
    body('employmentHistory').optional().isArray().withMessage('Employment history must be an array'),
    body('employmentHistory.*.startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Employment start date must be valid'),
    body('employmentHistory.*.endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Employment end date must be valid'),
    optionalPhone('emergencyContact.phone', 'Emergency contact phone'),
  ],
  update: [
    idParam('id', 'Staff ID'),
    body('firstName').optional({ values: 'falsy' }).trim().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional({ values: 'falsy' }).trim().notEmpty().withMessage('Last name cannot be empty'),
    body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Email must be valid').normalizeEmail(),
    optionalPhone('phone', 'Phone number'),
    body('role').optional({ values: 'falsy' }).isIn(allowedStaffRoles).withMessage('Staff role is invalid'),
    body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Department must be 80 characters or fewer'),
    body('staffCategory').optional({ values: 'falsy' }).trim().isLength({ max: 60 }).withMessage('Staff category must be 60 characters or fewer'),
    body('status').optional({ values: 'falsy' }).isIn(allowedStaffStatuses).withMessage('Staff status is invalid'),
    body('subjects').optional().isArray().withMessage('Subjects must be an array'),
    body('assignedClasses').optional().isArray().withMessage('Assigned classes must be an array'),
    body('classTeacherClasses').optional().isArray().withMessage('Class teacher classes must be an array'),
    body('permissions').optional().isArray().withMessage('Permissions must be an array'),
    body('employmentHistory').optional().isArray().withMessage('Employment history must be an array'),
    body('employmentHistory.*.startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Employment start date must be valid'),
    body('employmentHistory.*.endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Employment end date must be valid'),
    optionalPhone('emergencyContact.phone', 'Emergency contact phone'),
  ],
  teacherParam: [idParam('id', 'Staff ID')],
  uploadDocument: [
    idParam('id', 'Staff ID'),
    body('title').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Document title must be 120 characters or fewer'),
    body('docType').optional({ values: 'falsy' }).trim().isLength({ max: 50 }).withMessage('Document type must be 50 characters or fewer'),
  ],
};

const feeValidators = {
  createFee: [
    body('session').trim().notEmpty().withMessage('Session is required'),
    body('class').trim().notEmpty().withMessage('Class is required'),
    body('term').isIn(allowedTerms).withMessage('Term is invalid'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('description').optional({ values: 'falsy' }).trim(),
    body('items').optional().isArray().withMessage('Fee breakdown must be an array'),
    body('items.*.name').optional().trim().notEmpty().withMessage('Each fee item must have a name'),
    body('items.*.amount').optional().isFloat({ gt: 0 }).withMessage('Each fee item amount must be greater than zero'),
    body().custom((value) => {
      if (!value?.amount && (!Array.isArray(value?.items) || !value.items.length)) {
        throw new Error('Amount or fee breakdown is required');
      }
      return true;
    }),
  ],
  updateFee: [
    idParam('id', 'Fee ID'),
    body('session').optional({ values: 'falsy' }).trim().notEmpty().withMessage('Session is invalid'),
    body('class').optional({ values: 'falsy' }).trim().notEmpty().withMessage('Class is invalid'),
    body('term').optional({ values: 'falsy' }).isIn(allowedTerms).withMessage('Term is invalid'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('description').optional({ values: 'falsy' }).trim(),
    body('items').optional().isArray().withMessage('Fee breakdown must be an array'),
    body('items.*.name').optional().trim().notEmpty().withMessage('Each fee item must have a name'),
    body('items.*.amount').optional().isFloat({ gt: 0 }).withMessage('Each fee item amount must be greater than zero'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  ],
  recordPayment: [
    body('student').trim().notEmpty().withMessage('Student is required'),
    body('session').trim().notEmpty().withMessage('Session is required'),
    body('term').isIn(allowedTerms).withMessage('Term is invalid'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('paymentMethod').isIn(allowedPaymentMethods).withMessage('Payment method is invalid'),
    body('paymentDate').optional({ values: 'falsy' }).isISO8601().withMessage('Payment date must be a valid date'),
    body('notes').optional({ values: 'falsy' }).trim(),
  ],
  paymentStudentParam: [idParam('studentId', 'Student ID')],
};

const attendanceValidators = {
  mark: [
    body('classId').trim().notEmpty().withMessage('Class is required'),
    body('session').trim().notEmpty().withMessage('Session is required'),
    body('term').isIn(allowedTerms).withMessage('Term is invalid'),
    body('date').isISO8601().withMessage('Attendance date must be valid'),
    body('records').isArray({ min: 1 }).withMessage('Attendance records are required'),
    body('records.*.student').trim().notEmpty().withMessage('Each attendance record must include a student'),
    body('records.*.status').isIn(['present', 'absent']).withMessage('Attendance status must be present or absent'),
  ],
  attendanceParam: [idParam('id', 'Attendance ID')],
  classParam: [idParam('classId', 'Class ID')],
  studentParam: [idParam('studentId', 'Student ID')],
};

const resultValidators = {
  createOrUpdate: [
    body('student').trim().notEmpty().withMessage('Student is required'),
    body('session').trim().notEmpty().withMessage('Session is required'),
    body('term').isIn(allowedTerms).withMessage('Term is invalid'),
    body('classId').trim().notEmpty().withMessage('Class is required'),
    body('scores').isArray({ min: 1 }).withMessage('At least one score is required'),
    body('scores.*.subject').trim().notEmpty().withMessage('Each score must include a subject'),
    body('scores.*.ca').isFloat({ min: 0, max: 40 }).withMessage('CA score must be between 0 and 40'),
    body('scores.*.exam').isFloat({ min: 0, max: 60 }).withMessage('Exam score must be between 0 and 60'),
    body('comment').optional({ values: 'falsy' }).trim(),
  ],
  bulkApprove: [
    body('resultIds').isArray({ min: 1 }).withMessage('At least one result ID is required'),
    body('resultIds.*').trim().notEmpty().withMessage('Each result ID must be valid'),
  ],
  requestRevision: [
    idParam('id', 'Result ID'),
    body('reviewNote').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Review note must be 500 characters or fewer'),
  ],
  resultParam: [idParam('id', 'Result ID')],
  studentParam: [idParam('studentId', 'Student ID')],
  classParam: [idParam('classId', 'Class ID')],
};

const settingsValidators = {
  updateSchool: [
    body('name').optional({ values: 'falsy' }).trim().notEmpty().withMessage('School name cannot be empty'),
    body('address').optional({ values: 'falsy' }).trim(),
    optionalPhone('phone', 'School phone'),
    optionalEmail('email', 'School email'),
    body('motto').optional({ values: 'falsy' }).trim().isLength({ max: 160 }).withMessage('Motto must be 160 characters or fewer'),
    body('aboutUs').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }).withMessage('About us must be 2000 characters or fewer'),
    body('primaryColor').optional({ values: 'falsy' }).trim().matches(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i).withMessage('Primary color must be a valid hex color'),
    body('secondaryColor').optional({ values: 'falsy' }).trim().matches(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i).withMessage('Secondary color must be a valid hex color'),
    body('currentTerm').optional({ values: 'falsy' }).isIn(allowedTerms).withMessage('Current term is invalid'),
    body('customDomain').optional().trim(),
  ],
  createSession: [
    body('name').trim().notEmpty().withMessage('Session name is required'),
    body('name').custom((value) => {
      if (!isAcademicSessionName(value)) throw new Error('Session name must use yyyy/yyyy format, for example 2026/2027');
      return true;
    }),
    body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Session start date must be valid'),
    body('endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Session end date must be valid'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
    body('terms').optional().isArray().withMessage('Terms must be an array'),
    body('terms.*.name').optional().isIn(allowedTerms).withMessage('Each term name must be valid'),
    body('terms.*.startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Each term start date must be valid'),
    body('terms.*.endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Each term end date must be valid'),
  ],
  updateSession: [
    idParam('id', 'Session ID'),
    body('name').optional({ values: 'falsy' }).trim().notEmpty().withMessage('Session name cannot be empty'),
    body('name').optional({ values: 'falsy' }).custom((value) => {
      if (!isAcademicSessionName(value)) throw new Error('Session name must use yyyy/yyyy format, for example 2026/2027');
      return true;
    }),
    body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Session start date must be valid'),
    body('endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Session end date must be valid'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
    body('terms').optional().isArray().withMessage('Terms must be an array'),
    body('terms.*.name').optional().isIn(allowedTerms).withMessage('Each term name must be valid'),
    body('terms.*.startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Each term start date must be valid'),
    body('terms.*.endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Each term end date must be valid'),
  ],
  activateSession: [
    idParam('id', 'Session ID'),
    body('termName').optional({ values: 'falsy' }).isIn(allowedTerms).withMessage('Term name is invalid'),
  ],
  createClass: [
    body('name').trim().notEmpty().withMessage('Class name is required'),
    body('level').isIn(allowedClassLevels).withMessage('Class level is invalid'),
  ],
  createSubject: [
    body('name').trim().notEmpty().withMessage('Subject name is required'),
    body('code').optional({ values: 'falsy' }).trim().isLength({ max: 20 }).withMessage('Subject code must be 20 characters or fewer'),
  ],
  createDepartment: [
    body('name').trim().notEmpty().withMessage('Department name is required'),
    body('category').optional({ values: 'falsy' }).trim().isLength({ max: 60 }).withMessage('Department category must be 60 characters or fewer'),
    body('description').optional({ values: 'falsy' }).trim().isLength({ max: 240 }).withMessage('Department description must be 240 characters or fewer'),
  ],
  idParam,
};

const announcementValidators = {
  create: [
    body('title').trim().notEmpty().withMessage('Announcement title is required'),
    body('message').trim().notEmpty().withMessage('Announcement message is required'),
    body('priority').optional({ values: 'falsy' }).isIn(allowedAnnouncementPriorities).withMessage('Announcement priority is invalid'),
    body('audience').optional({ values: 'falsy' }).isIn(allowedAnnouncementAudiences).withMessage('Announcement audience is invalid'),
  ],
  idParam: [idParam('id', 'Announcement ID')],
};

const websiteValidators = {
  updateSettings: [
    body('mode').optional({ values: 'falsy' }).isIn(['draft', 'publish', 'discard']).withMessage('Save mode is invalid'),
    body('templateId').optional({ values: 'falsy' }).isIn(allowedWebsiteTemplates).withMessage('Website template is invalid'),
    body('isPublished').optional().isBoolean().withMessage('isPublished must be true or false'),
    body('headline').optional({ values: 'falsy' }).trim().isLength({ max: 180 }).withMessage('Headline must be 180 characters or fewer'),
    body('intro').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Intro text must be 1000 characters or fewer'),
    body('primaryAction').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Primary action must be 80 characters or fewer'),
    body('announcement').optional({ values: 'falsy' }).trim().isLength({ max: 240 }).withMessage('Announcement must be 240 characters or fewer'),
    body('facebook').optional({ values: 'falsy' }).trim().isLength({ max: 240 }).withMessage('Facebook URL is too long'),
    body('instagram').optional({ values: 'falsy' }).trim().isLength({ max: 240 }).withMessage('Instagram URL is too long'),
    body('x').optional({ values: 'falsy' }).trim().isLength({ max: 240 }).withMessage('X URL is too long'),
    body('metaTitle').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Meta title must be 120 characters or fewer'),
    body('metaDescription').optional({ values: 'falsy' }).trim().isLength({ max: 220 }).withMessage('Meta description must be 220 characters or fewer'),
  ],
  savePage: [
    body('title').trim().notEmpty().withMessage('Page title is required').isLength({ max: 120 }).withMessage('Page title must be 120 characters or fewer'),
    body('slug').trim().notEmpty().withMessage('Page slug is required').matches(/^\/?[a-z0-9-]+(?:\/[a-z0-9-]+)*$|^\/$/).withMessage('Page slug is invalid'),
    body('summary').optional({ values: 'falsy' }).trim().isLength({ max: 320 }).withMessage('Page summary must be 320 characters or fewer'),
    body('blocks').optional(),
    body('contentHtml').optional({ values: 'falsy' }).isString().withMessage('Page HTML must be text'),
    body('content').optional(),
    body('status').optional({ values: 'falsy' }).isIn(allowedWebsiteStatuses).withMessage('Page status is invalid'),
  ],
  savePost: [
    body('title').trim().notEmpty().withMessage('Article title is required').isLength({ max: 160 }).withMessage('Article title must be 160 characters or fewer'),
    body('slug').optional({ values: 'falsy' }).trim().matches(/^[a-z0-9-]+$/).withMessage('Article slug is invalid'),
    body('category').optional({ values: 'falsy' }).trim().isLength({ max: 60 }).withMessage('Category must be 60 characters or fewer'),
    body('excerpt').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Excerpt must be 500 characters or fewer'),
    body('content').optional().isObject().withMessage('Article content must be an editor document'),
    body('contentHtml').optional({ values: 'falsy' }).isString().withMessage('Article HTML must be text'),
    body('featuredImageUrl').optional({ values: 'falsy' }).trim().isURL().withMessage('Featured image URL is invalid'),
    body('status').optional({ values: 'falsy' }).isIn(allowedWebsiteStatuses).withMessage('Article status is invalid'),
  ],
  mediaMeta: [
    body('purpose').optional({ values: 'falsy' }).isIn(allowedWebsitePurposes).withMessage('Media purpose is invalid'),
    body('altText').optional({ values: 'falsy' }).trim().isLength({ max: 180 }).withMessage('Alt text must be 180 characters or fewer'),
  ],
  submitInquiry: [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }).withMessage('Name is too long'),
    body('email').trim().isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
    optionalPhone('phone', 'Phone number'),
    body('subject').optional({ values: 'falsy' }).trim().isLength({ max: 180 }).withMessage('Subject is too long'),
    body('message').trim().notEmpty().withMessage('Message is required').isLength({ max: 3000 }).withMessage('Message must be 3000 characters or fewer'),
  ],
  idParam: [idParam('id', 'Website item ID')],
};

module.exports = {
  announcementValidators,
  attendanceValidators,
  authValidators,
  feeValidators,
  resultValidators,
  settingsValidators,
  setupValidators,
  studentValidators,
  teacherValidators,
  websiteValidators,
};
