import api from './api';

export const authService = {
  login: async (identifier, password, schoolHint) => {
    const payload = { identifier, password };
    if (schoolHint) payload.schoolHint = schoolHint;
    const res = await api.post('/auth/login', payload);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data;
  },
  changePassword: async (data) => {
    const res = await api.put('/auth/change-password', data);
    return res.data;
  },
};

export const setupService = {
  checkSubdomain: async (subdomain) => {
    const res = await api.get(`/setup/check/${subdomain}`);
    return res.data;
  },
  register: async (data) => {
    const res = await api.post('/setup/register', data);
    return res.data;
  },
  updateBranding: async (formData) => {
    const res = await api.put('/setup/branding', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data;
  },
  configureAcademic: async (data) => {
    const res = await api.put('/setup/academic', data);
    return res.data;
  },
};

export const studentService = {
  getAll: async (params) => { const res = await api.get('/students', { params }); return res.data; },
  getOne: async (id) => { const res = await api.get(`/students/${id}`); return res.data; },
  create: async (data) => { const res = await api.post('/students', data); return res.data; },
  update: async (id, data) => { const res = await api.put(`/students/${id}`, data); return res.data; },
  delete: async (id) => { const res = await api.delete(`/students/${id}`); return res.data; },
  bulkImport: async (formData) => {
    const res = await api.post('/students/bulk-import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data;
  },
  downloadBulkImportTemplate: async () => {
    const res = await api.get('/students/bulk-import/template', { responseType: 'blob' });
    return res.data;
  },
  uploadPhoto: async (id, formData) => {
    const res = await api.post(`/students/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  resetPortalAccess: async (id) => {
    const res = await api.post(`/students/${id}/portal-access/reset`);
    return res.data;
  },
  exportStudents: async (params) => {
    const res = await api.get('/students/export', { params, responseType: 'blob' });
    return res.data;
  },
  bulkTransfer: async (data) => {
    const res = await api.post('/students/bulk-transfer', data);
    return res.data;
  },
};

export const teacherService = {
  getAll: async () => { const res = await api.get('/teachers'); return res.data; },
  getById: async (id) => { const res = await api.get(`/teachers/${id}`); return res.data; },
  create: async (data) => { const res = await api.post('/teachers', data); return res.data; },
  update: async (id, data) => { const res = await api.put(`/teachers/${id}`, data); return res.data; },
  delete: async (id) => { const res = await api.delete(`/teachers/${id}`); return res.data; },
  uploadPhoto: async (id, formData) => {
    const res = await api.post(`/teachers/${id}/photo`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data;
  },
  uploadDocument: async (id, formData) => {
      const res = await api.post(`/teachers/${id}/documents`, formData, { headers: { 'Content-Type': 'multipart/form-data' }});
      return res.data;
    }
};

export const feeService = {
  getFees: async (params) => { const res = await api.get('/fees', { params }); return res.data; },
  createFee: async (data) => { const res = await api.post('/fees', data); return res.data; },
  updateFee: async (id, data) => { const res = await api.put(`/fees/${id}`, data); return res.data; },
  deleteFee: async (id) => { const res = await api.delete(`/fees/${id}`); return res.data; },
  getPayments: async (params) => { const res = await api.get('/payments', { params }); return res.data; },
  recordPayment: async (data) => { const res = await api.post('/payments', data); return res.data; },
  getStudentPayments: async (studentId) => { const res = await api.get(`/payments/student/${studentId}`); return res.data; },
  getOutstanding: async (params) => { const res = await api.get('/payments/outstanding', { params }); return res.data; },
  reversePayment: async (id, reason) => { const res = await api.post(`/payments/${id}/reverse`, { reason }); return res.data; },
  getStudentLedger: async (studentId) => { const res = await api.get(`/payments/student/${studentId}/ledger`); return res.data; },
};

export const attendanceService = {
  mark: async (data) => { const res = await api.post('/attendance', data); return res.data; },
  getPending: async (params) => { const res = await api.get('/attendance/pending', { params }); return res.data; },
  approve: async (id) => { const res = await api.put(`/attendance/${id}/approve`); return res.data; },
  getSummary: async (params) => { const res = await api.get('/attendance/summary', { params }); return res.data; },
  getClass: async (classId, params) => { const res = await api.get(`/attendance/class/${classId}`, { params }); return res.data; },
  getStudent: async (studentId, params) => { const res = await api.get(`/attendance/student/${studentId}`, { params }); return res.data; },
};

export const announcementService = {
  getAll: async (params) => { const res = await api.get('/announcements', { params }); return res.data; },
  create: async (data) => { const res = await api.post('/announcements', data); return res.data; },
  delete: async (id) => { const res = await api.delete(`/announcements/${id}`); return res.data; },
};

export const websiteService = {
  getSettings: async () => { const res = await api.get('/website'); return res.data; },
  updateSettings: async (data) => { const res = await api.put('/website', data); return res.data; },
  createPage: async (data) => { const res = await api.post('/website/pages', data); return res.data; },
  savePage: async (id, data) => { const res = await api.put(`/website/pages/${id}`, data); return res.data; },
  deletePage: async (id) => { const res = await api.delete(`/website/pages/${id}`); return res.data; },
  createPost: async (data) => { const res = await api.post('/website/posts', data); return res.data; },
  updatePost: async (id, data) => { const res = await api.put(`/website/posts/${id}`, data); return res.data; },
  deletePost: async (id) => { const res = await api.delete(`/website/posts/${id}`); return res.data; },
  uploadMedia: async (formData) => {
    const res = await api.post('/website/media', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data;
  },
  updateMedia: async (id, data) => {
    const res = await api.put(`/website/media/${id}`, data);
    return res.data;
  },
  deleteMedia: async (id) => {
    const res = await api.delete(`/website/media/${id}`);
    return res.data;
  },
  getPublic: async (schoolHint) => {
    const params = {};
    if (schoolHint) {
      if (String(schoolHint).includes('.')) params.domain = schoolHint;
      else params.subdomain = schoolHint;
    }
    const res = await api.get('/website/public', { params });
    return res.data;
  },
  submitInquiry: async (data, schoolHint) => {
    const params = {};
    if (schoolHint) {
      if (String(schoolHint).includes('.')) params.domain = schoolHint;
      else params.subdomain = schoolHint;
    }
    const res = await api.post('/website/public/inquiry', data, { params });
    return res.data;
  },
  getInquiries: async (params) => {
    const res = await api.get('/website/inquiries', { params });
    return res.data;
  },
  updateInquiryStatus: async (id, status) => {
    const res = await api.put(`/website/inquiries/${id}`, { status });
    return res.data;
  },
  deleteInquiry: async (id) => {
    const res = await api.delete(`/website/inquiries/${id}`);
    return res.data;
  },
};

export const resultService = {
  saveResult: async (data) => { const res = await api.post('/results', data); return res.data; },
  getPendingResults: async (params) => { const res = await api.get('/results/pending', { params }); return res.data; },
  getRevisionRequests: async () => { const res = await api.get('/results/revision-requests'); return res.data; },
  bulkApprove: async (resultIds) => { const res = await api.put('/results/approve-bulk', { resultIds }); return res.data; },
  approve: async (id) => { const res = await api.put(`/results/${id}/approve`); return res.data; },
  requestRevision: async (id, reviewNote) => { const res = await api.put(`/results/${id}/request-revision`, { reviewNote }); return res.data; },
  getStudentResults: async (studentId, params) => { const res = await api.get(`/results/student/${studentId}`, { params }); return res.data; },
  getClassResults: async (classId, params) => { const res = await api.get(`/results/class/${classId}`, { params }); return res.data; },
  downloadReportCard: async (resultId) => {
    const res = await api.get(`/results/${resultId}/report-card`, { responseType: 'blob' });
    return res.data;
  },
};

export const settingsService = {
  getSettings: async () => { const res = await api.get('/settings'); return res.data; },
  getDashboardStats: async () => { const res = await api.get('/settings/dashboard'); return res.data; },
  updateSchool: async (data) => { const res = await api.put('/settings/school', data); return res.data; },
  verifyCustomDomain: async () => { const res = await api.post('/settings/school/verify-domain'); return res.data; },
  createSession: async (data) => { const res = await api.post('/settings/sessions', data); return res.data; },
  updateSession: async (id, data) => { const res = await api.put(`/settings/sessions/${id}`, data); return res.data; },
  activateSession: async (id, data) => { const res = await api.put(`/settings/sessions/${id}/activate`, data); return res.data; },
  createClass: async (data) => { const res = await api.post('/settings/classes', data); return res.data; },
  deleteClass: async (id) => { const res = await api.delete(`/settings/classes/${id}`); return res.data; },
  createSubject: async (data) => { const res = await api.post('/settings/subjects', data); return res.data; },
  deleteSubject: async (id) => { const res = await api.delete(`/settings/subjects/${id}`); return res.data; },
  createDepartment: async (data) => { const res = await api.post('/settings/departments', data); return res.data; },
  deleteDepartment: async (id) => { const res = await api.delete(`/settings/departments/${id}`); return res.data; },
  assignClassTeacher: async (classId, teacherId) => { const res = await api.put(`/settings/classes/${classId}/class-teacher`, { teacherId }); return res.data; },
  getAuditLogs: async (params) => { const res = await api.get('/settings/audit-logs', { params }); return res.data; },
  getTimetable: async (params) => { const res = await api.get('/timetable', { params }); return res.data; },
  saveTimetableEntry: async (data) => { const res = await api.post('/timetable', data); return res.data; },
  deleteTimetableEntry: async (id) => { const res = await api.delete(`/timetable/${id}`); return res.data; },
  approveTimetable: async (classId) => { const res = await api.post('/timetable/approve', { classId }); return res.data; },
  getTimetableSuggestions: async (params) => { const res = await api.get('/timetable/suggestions', { params }); return res.data; },
  updateTimetableSuggestionStatus: async (id, status) => { const res = await api.put(`/timetable/suggestions/${id}`, { status }); return res.data; },
  allocateClassSubjects: async (classId, subjectIds) => { const res = await api.put(`/settings/classes/${classId}/subjects`, { subjectIds }); return res.data; },
};

export const portalService = {
  getStudentDashboard: async () => { const res = await api.get('/portal/student/dashboard'); return res.data; },
  getTeacherDashboard: async () => { const res = await api.get('/portal/teacher/dashboard'); return res.data; },
  submitTimetableSuggestion: async (suggestion) => { const res = await api.post('/timetable/suggest', { suggestion }); return res.data; },
  getTimetableSuggestions: async () => { const res = await api.get('/timetable/suggestions'); return res.data; },
};

export const notificationService = {
  getAll: async () => { const res = await api.get('/notifications'); return res.data; },
  markAllRead: async () => { const res = await api.put('/notifications/mark-all-read'); return res.data; },
  markRead: async (id) => { const res = await api.put(`/notifications/${id}/read`); return res.data; },
};
