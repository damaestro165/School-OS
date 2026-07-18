const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const TERM_LABEL_TO_ENUM = {
  'First Term': 'FIRST_TERM',
  'Second Term': 'SECOND_TERM',
  'Third Term': 'THIRD_TERM',
};

const TERM_ENUM_TO_LABEL = {
  FIRST_TERM: 'First Term',
  SECOND_TERM: 'Second Term',
  THIRD_TERM: 'Third Term',
};

const CLASS_LEVEL_LABEL_TO_ENUM = {
  Nursery: 'NURSERY',
  Primary: 'PRIMARY',
  'Junior Secondary': 'JUNIOR_SECONDARY',
  'Senior Secondary': 'SENIOR_SECONDARY',
};

const CLASS_LEVEL_ENUM_TO_LABEL = {
  NURSERY: 'Nursery',
  PRIMARY: 'Primary',
  JUNIOR_SECONDARY: 'Junior Secondary',
  SENIOR_SECONDARY: 'Senior Secondary',
};

const DOMAIN_STATUS_ENUM_TO_LABEL = {
  SUBDOMAIN_ONLY: 'subdomain_only',
  PENDING_VERIFICATION: 'pending_verification',
  VERIFIED: 'verified',
};

const DOMAIN_STATUS_LABEL_TO_ENUM = {
  subdomain_only: 'SUBDOMAIN_ONLY',
  pending_verification: 'PENDING_VERIFICATION',
  verified: 'VERIFIED',
};

const USER_ROLE_ENUM_TO_LABEL = {
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
  ACCOUNTANT: 'accountant',
};

const USER_ROLE_LABEL_TO_ENUM = {
  admin: 'ADMIN',
  teacher: 'TEACHER',
  student: 'STUDENT',
  accountant: 'ACCOUNTANT',
};

const USER_STATUS_ENUM_TO_LABEL = {
  ACTIVE: 'active',
  ON_LEAVE: 'on_leave',
  TERMINATED: 'terminated',
};

const USER_STATUS_LABEL_TO_ENUM = {
  active: 'ACTIVE',
  on_leave: 'ON_LEAVE',
  terminated: 'TERMINATED',
};

const PAYMENT_METHOD_LABEL_TO_ENUM = {
  Cash: 'CASH',
  'Bank Transfer': 'BANK_TRANSFER',
  POS: 'POS',
  Cheque: 'CHEQUE',
};

const PAYMENT_METHOD_ENUM_TO_LABEL = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank Transfer',
  POS: 'POS',
  CHEQUE: 'Cheque',
};

const RESULT_REVIEW_STATUS_ENUM_TO_LABEL = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REVISION_REQUESTED: 'revision_requested',
};

const RESULT_REVIEW_STATUS_LABEL_TO_ENUM = {
  pending: 'PENDING',
  approved: 'APPROVED',
  revision_requested: 'REVISION_REQUESTED',
};

const ANNOUNCEMENT_PRIORITY_ENUM_TO_LABEL = {
  GENERAL: 'general',
  IMPORTANT: 'important',
  URGENT: 'urgent',
};

const ANNOUNCEMENT_PRIORITY_LABEL_TO_ENUM = {
  general: 'GENERAL',
  important: 'IMPORTANT',
  urgent: 'URGENT',
};

const ANNOUNCEMENT_AUDIENCE_ENUM_TO_LABEL = {
  ALL: 'all',
  STAFF: 'staff',
  STUDENTS: 'students',
};

const ANNOUNCEMENT_AUDIENCE_LABEL_TO_ENUM = {
  all: 'ALL',
  staff: 'STAFF',
  students: 'STUDENTS',
};

const toTermEnum = (value) => TERM_LABEL_TO_ENUM[value] || value || 'FIRST_TERM';
const toTermLabel = (value) => TERM_ENUM_TO_LABEL[value] || value || 'First Term';
const toClassLevelEnum = (value) => CLASS_LEVEL_LABEL_TO_ENUM[value] || value || 'PRIMARY';
const toClassLevelLabel = (value) => CLASS_LEVEL_ENUM_TO_LABEL[value] || value || 'Primary';
const toDomainStatusEnum = (value) => DOMAIN_STATUS_LABEL_TO_ENUM[value] || value || 'SUBDOMAIN_ONLY';
const toDomainStatusLabel = (value) => DOMAIN_STATUS_ENUM_TO_LABEL[value] || value || 'subdomain_only';
const toUserRoleEnum = (value) => USER_ROLE_LABEL_TO_ENUM[value] || value || 'TEACHER';
const toUserRoleLabel = (value) => USER_ROLE_ENUM_TO_LABEL[value] || value || 'teacher';
const toUserStatusLabel = (value) => USER_STATUS_ENUM_TO_LABEL[value] || value || 'active';
const toPaymentMethodEnum = (value) => PAYMENT_METHOD_LABEL_TO_ENUM[value] || value || 'CASH';
const toPaymentMethodLabel = (value) => PAYMENT_METHOD_ENUM_TO_LABEL[value] || value || 'Cash';
const toResultReviewStatusEnum = (value) => RESULT_REVIEW_STATUS_LABEL_TO_ENUM[value] || value || 'PENDING';
const toResultReviewStatusLabel = (value) => RESULT_REVIEW_STATUS_ENUM_TO_LABEL[value] || value || 'pending';
const toAnnouncementPriorityEnum = (value) => ANNOUNCEMENT_PRIORITY_LABEL_TO_ENUM[value] || value || 'GENERAL';
const toAnnouncementPriorityLabel = (value) => ANNOUNCEMENT_PRIORITY_ENUM_TO_LABEL[value] || value || 'general';
const toAnnouncementAudienceEnum = (value) => ANNOUNCEMENT_AUDIENCE_LABEL_TO_ENUM[value] || value || 'ALL';
const toAnnouncementAudienceLabel = (value) => ANNOUNCEMENT_AUDIENCE_ENUM_TO_LABEL[value] || value || 'all';

const defaultSessionTerms = () => ([
  { name: 'FIRST_TERM' },
  { name: 'SECOND_TERM' },
  { name: 'THIRD_TERM' },
]);

const serializeSubject = (subject) => {
  if (!subject) return null;
  return {
    _id: subject.id,
    name: subject.name,
    code: subject.code || '',
    isActive: subject.isActive,
    createdAt: subject.createdAt,
    updatedAt: subject.updatedAt,
  };
};

const serializeDepartment = (department) => {
  if (!department) return null;
  return {
    _id: department.id,
    name: department.name,
    category: department.category || 'support',
    description: department.description || '',
    isActive: department.isActive,
    createdAt: department.createdAt,
    updatedAt: department.updatedAt,
  };
};

const serializeUserLite = (user) => {
  if (!user) return null;
  const roleLabel = toUserRoleLabel(user.role);
  return {
    _id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone || '',
    avatar: user.avatar || null,
    department: user.department || (roleLabel === 'admin' ? 'Administration' : roleLabel === 'accountant' ? 'Bursary' : 'Teaching'),
    staffCategory: user.staffCategory || roleLabel,
    role: roleLabel,
    status: toUserStatusLabel(user.status),
    isActive: user.isActive,
  };
};

const serializeClass = (cls) => {
  if (!cls) return null;
  return {
    _id: cls.id,
    name: cls.name,
    level: toClassLevelLabel(cls.level),
    capacity: cls.capacity,
    isActive: cls.isActive,
    classTeacher: cls.classTeacher ? serializeUserLite(cls.classTeacher) : null,
    subjects: Array.isArray(cls.subjectAllocations) ? cls.subjectAllocations.map(sa => sa.subjectId) : [],
    createdAt: cls.createdAt,
    updatedAt: cls.updatedAt,
  };
};

const serializeSessionTerm = (term) => ({
  _id: term.id,
  name: toTermLabel(term.name),
  startDate: term.startDate,
  endDate: term.endDate,
});

const serializeSession = (session) => {
  if (!session) return null;
  return {
    _id: session.id,
    name: session.name,
    startDate: session.startDate,
    endDate: session.endDate,
    isActive: session.isActive,
    terms: Array.isArray(session.terms) ? session.terms.map(serializeSessionTerm) : [],
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
};

const serializeSchool = (school) => {
  if (!school) return null;
  return {
    _id: school.id,
    name: school.name,
    subdomain: school.subdomain,
    customDomain: school.customDomain,
    customDomainVerified: school.customDomainVerified,
    customDomainVerifiedAt: school.customDomainVerifiedAt,
    domainStatus: toDomainStatusLabel(school.domainStatus),
    logo: school.logo,
    primaryColor: school.primaryColor,
    secondaryColor: school.secondaryColor,
    motto: school.motto,
    address: school.address,
    phone: school.phone,
    email: school.email,
    aboutUs: school.aboutUs,
    currentSession: school.currentSession && typeof school.currentSession === 'object'
      ? serializeSession(school.currentSession)
      : school.currentSessionId || null,
    currentTerm: toTermLabel(school.currentTerm),
    totalStudents: school.totalStudents,
    totalTeachers: school.totalTeachers,
    isActive: school.isActive,
    setupComplete: school.setupComplete,
    createdAt: school.createdAt,
    updatedAt: school.updatedAt,
  };
};

const serializeStudent = (student) => {
  if (!student) return null;
  return {
    _id: student.id,
    studentId: student.studentId,
    firstName: student.firstName,
    lastName: student.lastName,
    middleName: student.middleName || '',
    dateOfBirth: student.dateOfBirth,
    gender: student.gender === 'MALE' ? 'Male' : 'Female',
    class: student.class ? serializeClass(student.class) : null,
    admissionDate: student.admissionDate,
    status: student.status,
    parentName: student.parentName || '',
    parentPhone: student.parentPhone || '',
    parentEmail: student.parentEmail || '',
    parentAddress: student.parentAddress || '',
    photo: student.photo || null,
    userAccount: student.userAccount ? serializeUserLite(student.userAccount) : (student.userAccountId || null),
    isActive: student.isActive,
    createdAt: student.createdAt,
    updatedAt: student.updatedAt,
  };
};

const serializeFee = (fee) => {
  if (!fee) return null;
  const items = Array.isArray(fee.items)
    ? fee.items.map((item) => ({
        name: item?.name || '',
        amount: Number(item?.amount || 0),
      })).filter((item) => item.name && item.amount > 0)
    : [];

  return {
    _id: fee.id,
    amount: Number(fee.amount || 0),
    description: fee.description || 'School Fees',
    items,
    term: toTermLabel(fee.term),
    isActive: fee.isActive,
    class: fee.class ? serializeClass(fee.class) : null,
    session: fee.session ? serializeSession(fee.session) : null,
    createdAt: fee.createdAt,
    updatedAt: fee.updatedAt,
  };
};

const serializePayment = (payment) => {
  if (!payment) return null;
  return {
    _id: payment.id,
    amount: Number(payment.amount || 0),
    term: toTermLabel(payment.term),
    paymentMethod: toPaymentMethodLabel(payment.paymentMethod),
    paymentDate: payment.paymentDate,
    receiptNumber: payment.receiptNumber,
    notes: payment.notes || '',
    student: payment.student
      ? {
          _id: payment.student.id,
          firstName: payment.student.firstName,
          lastName: payment.student.lastName,
          studentId: payment.student.studentId,
          class: payment.student.class ? serializeClass(payment.student.class) : null,
        }
      : null,
    session: payment.session ? serializeSession(payment.session) : null,
    recordedBy: payment.recordedBy ? serializeUserLite(payment.recordedBy) : null,
    status: payment.status,
    reversedAt: payment.reversedAt,
    reversedById: payment.reversedById,
    reversalReason: payment.reversalReason,
    reversedBy: payment.reversedBy ? serializeUserLite(payment.reversedBy) : null,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
};

const serializeAttendance = (attendance) => {
  if (!attendance) return null;
  return {
    _id: attendance.id,
    class: attendance.class ? serializeClass(attendance.class) : null,
    session: attendance.session ? serializeSession(attendance.session) : null,
    term: toTermLabel(attendance.term),
    date: attendance.date,
    markedBy: attendance.markedBy ? serializeUserLite(attendance.markedBy) : null,
    isApproved: Boolean(attendance.isApproved),
    approvedBy: attendance.approvedBy ? serializeUserLite(attendance.approvedBy) : (attendance.approvedById || null),
    reviewStatus: attendance.reviewStatus || (attendance.isApproved ? 'approved' : 'pending'),
    reviewNote: attendance.reviewNote || '',
    records: Array.isArray(attendance.records)
      ? attendance.records.map((record) => ({
          student: record.student
            ? {
                _id: record.student.id,
                firstName: record.student.firstName,
                lastName: record.student.lastName,
                studentId: record.student.studentId,
              }
            : record.studentId,
          status: record.status === 'PRESENT' ? 'present' : 'absent',
        }))
      : [],
    createdAt: attendance.createdAt,
    updatedAt: attendance.updatedAt,
  };
};

const serializeAnnouncement = (announcement) => {
  if (!announcement) return null;
  return {
    _id: announcement.id,
    title: announcement.title,
    message: announcement.message,
    priority: toAnnouncementPriorityLabel(announcement.priority),
    audience: toAnnouncementAudienceLabel(announcement.audience),
    isPublished: announcement.isPublished,
    publishedAt: announcement.publishedAt,
    publishedBy: announcement.publishedBy ? serializeUserLite(announcement.publishedBy) : null,
    createdAt: announcement.createdAt,
    updatedAt: announcement.updatedAt,
  };
};

const calculateGrade = (total) => {
  if (total >= 70) return 'A';
  if (total >= 60) return 'B';
  if (total >= 50) return 'C';
  if (total >= 40) return 'D';
  return 'F';
};

const normalizeResultScores = (scores = [], enteredById = null) => {
  return (Array.isArray(scores) ? scores : []).map((score) => {
    const ca = Number(score?.ca || 0);
    const exam = Number(score?.exam || 0);
    const total = ca + exam;
    return {
      subjectId: score.subject,
      ca,
      exam,
      total,
      grade: calculateGrade(total),
      enteredById,
    };
  });
};

const calculateResultSummary = (scores = []) => {
  const totalScore = scores.reduce((sum, score) => sum + Number(score.total || 0), 0);
  const averageScore = scores.length ? Number((totalScore / scores.length).toFixed(2)) : 0;
  return { totalScore, averageScore };
};

const serializeResult = (result) => {
  if (!result) return null;
  return {
    _id: result.id,
    student: result.student
      ? {
          _id: result.student.id,
          firstName: result.student.firstName,
          lastName: result.student.lastName,
          middleName: result.student.middleName || '',
          studentId: result.student.studentId,
        }
      : null,
    session: result.session ? serializeSession(result.session) : null,
    term: toTermLabel(result.term),
    class: result.class ? serializeClass(result.class) : null,
    scores: Array.isArray(result.scores)
      ? result.scores.map((score) => ({
          _id: `${result.id}_${score.subjectId}`,
          subject: score.subject ? serializeSubject(score.subject) : { _id: score.subjectId },
          ca: Number(score.ca || 0),
          exam: Number(score.exam || 0),
          total: Number(score.total || 0),
          grade: score.grade || calculateGrade(Number(score.total || 0)),
          enteredBy: score.enteredBy ? serializeUserLite(score.enteredBy) : (score.enteredById || null),
        }))
      : [],
    totalScore: Number(result.totalScore || 0),
    averageScore: Number(result.averageScore || 0),
    position: result.position,
    reviewStatus: toResultReviewStatusLabel(result.reviewStatus),
    isApproved: result.isApproved,
    approvedBy: result.approvedBy ? serializeUserLite(result.approvedBy) : (result.approvedById || null),
    comment: result.comment || '',
    reviewNote: result.reviewNote || '',
    createdAt: result.createdAt,
    updatedAt: result.updatedAt,
  };
};

const serializeUser = (user) => {
  if (!user) return null;
  const resolvedStudentRecordId = user.studentRecord?.id || user.studentRecordId || null;
  const roleLabel = toUserRoleLabel(user.role);
  return {
    _id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone || '',
    role: roleLabel,
    department: user.department || (roleLabel === 'admin' ? 'Administration' : roleLabel === 'accountant' ? 'Bursary' : 'Teaching'),
    staffCategory: user.staffCategory || roleLabel,
    status: toUserStatusLabel(user.status),
    permissions: user.permissions || [],
    emergencyContact: {
      name: user.emergencyContactName || '',
      relationship: user.emergencyContactRole || '',
      phone: user.emergencyContactPhone || '',
    },
    employmentHistory: Array.isArray(user.employmentHistory)
      ? user.employmentHistory.map((item) => ({
          employer: item.employer || '',
          jobRole: item.jobRole || '',
          startDate: item.startDate,
          endDate: item.endDate,
        }))
      : [],
    documents: Array.isArray(user.documents)
      ? user.documents.map((item) => ({
          title: item.title || 'Untitled Document',
          docType: item.docType || 'other',
          fileUrl: item.fileUrl || '',
          uploadedAt: item.uploadedAt,
        }))
      : [],
    studentRecord: resolvedStudentRecordId ? { _id: resolvedStudentRecordId } : null,
    isActive: user.isActive,
    school: user.school ? serializeSchool(user.school) : null,
    subjects: Array.isArray(user.subjectLinks)
      ? user.subjectLinks.map((link) => serializeSubject(link.subject))
      : [],
    assignedClasses: Array.isArray(user.assignedClassLinks)
      ? user.assignedClassLinks.map((link) => serializeClass(link.class))
      : [],
    classTeacherClasses: Array.isArray(user.teachingClasses)
      ? user.teachingClasses.map(serializeClass)
      : [],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

const comparePassword = (password, hash) => bcrypt.compare(password, hash);

const signJwt = (user) =>
  jwt.sign(
    {
      id: user.id,
      role: toUserRoleLabel(user.role),
      school: user.schoolId,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );

const buildSessionTermsInput = (terms = []) => {
  if (!Array.isArray(terms) || terms.length === 0) {
    return defaultSessionTerms();
  }

  return terms.map((term) => ({
    name: toTermEnum(term.name),
    startDate: term.startDate ? new Date(term.startDate) : null,
    endDate: term.endDate ? new Date(term.endDate) : null,
  }));
};

const normalizeOptionalDate = (value) => (value ? new Date(value) : null);

module.exports = {
  buildSessionTermsInput,
  comparePassword,
  hashPassword,
  normalizeOptionalDate,
  normalizeResultScores,
  calculateResultSummary,
  serializeClass,
  serializeDepartment,
  serializeFee,
  serializeAttendance,
  serializeAnnouncement,
  serializePayment,
  serializeResult,
  serializeSchool,
  serializeSession,
  serializeStudent,
  serializeSubject,
  serializeUser,
  signJwt,
  toAnnouncementAudienceEnum,
  toAnnouncementPriorityEnum,
  toClassLevelEnum,
  toDomainStatusEnum,
  toPaymentMethodEnum,
  toResultReviewStatusEnum,
  toTermEnum,
  toTermLabel,
  toUserRoleEnum,
};
