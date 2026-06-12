export const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const isValidPhone = (phone) => {
  // Accepts digits, spaces, plus, hyphens, min 10 chars
  return /^[\d\s+\-()]{10,20}$/.test(phone);
};

export const validatePasswordStrength = (password) => {
  const errors = [];
  if (password.length < 8) errors.push('Must be at least 8 characters');
  if (!/[0-9]/.test(password)) errors.push('Must contain a number');
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) errors.push('Must contain a special character');
  return errors.length ? errors.join('. ') : null;
};

export const validateRequired = (value) => {
  if (!value || String(value).trim() === '') return 'This field is required';
  return null;
};

export const isValidAcademicSession = (value) => {
  const session = String(value || '').trim();
  if (!/^\d{4}\/\d{4}$/.test(session)) return false;

  const [start, end] = session.split('/').map(Number);
  return end === start + 1;
};

export const getAcademicSessionOptions = (baseYear = new Date().getFullYear()) => {
  const years = [baseYear - 1, baseYear, baseYear + 1, baseYear + 2];
  return years.map((year) => `${year}/${year + 1}`);
};

export const mapApiValidationErrors = (payload) => {
  const details = payload?.details;
  if (!Array.isArray(details)) return {};

  return details.reduce((acc, item) => {
    if (item?.field && item?.message && !acc[item.field]) {
      acc[item.field] = item.message;
    }
    return acc;
  }, {});
};

export const extractApiErrorMessage = (error, fallback = 'Something went wrong.') => {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};
