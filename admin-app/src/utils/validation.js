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
