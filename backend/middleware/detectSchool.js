const prisma = require('../db/prisma');
const { serializeSchool } = require('../utils/prismaAdapters');

const PLATFORM_DOMAINS = ['vercel.app', 'render.com', 'onrender.com', 'netlify.app', 'railway.app', 'fly.dev', 'herokuapp.com'];

const isLocalHost = (hostname) =>
  !hostname ||
  hostname === 'localhost' ||
  hostname === '127.0.0.1' ||
  hostname === '::1' ||
  hostname.endsWith('.localhost') ||
  PLATFORM_DOMAINS.some((platform) => hostname === platform || hostname.endsWith(`.${platform}`));

const normalizeHost = (value = '') => value.toLowerCase().trim().replace(/^https?:\/\//, '').split('/')[0].split(':')[0];

const extractSubdomainFromHost = (hostname) => {
  if (isLocalHost(hostname)) return null;

  const parts = hostname.split('.');
  if (parts.length < 3) return null;

  return parts[0] || null;
};

const extractSchoolIdentifier = (req) => {
  const hostHeader = req.get('host') || '';
  const hostname = normalizeHost(hostHeader);
  const schoolDomainHeader = normalizeHost(req.headers['x-school-domain'] || '');
  const schoolSubdomainHeader = String(req.headers['x-school-subdomain'] || '').toLowerCase().trim();
  const schoolDomainQuery = normalizeHost(req.query.domain || '');
  const schoolSubdomainQuery = String(req.query.subdomain || '').toLowerCase().trim();
  const bodySchoolHint = typeof req.body?.schoolHint === 'string' ? req.body.schoolHint.trim().toLowerCase() : '';

  if (schoolDomainHeader) return { customDomain: schoolDomainHeader };
  if (schoolSubdomainHeader) return { subdomain: schoolSubdomainHeader };
  if (schoolDomainQuery) return { customDomain: schoolDomainQuery };
  if (schoolSubdomainQuery) return { subdomain: schoolSubdomainQuery };

  if (bodySchoolHint) {
    const normalizedHint = normalizeHost(bodySchoolHint);
    if (normalizedHint.includes('.')) return { customDomain: normalizedHint };
    return { subdomain: normalizedHint };
  }

  if (!isLocalHost(hostname)) {
    const extractedSubdomain = extractSubdomainFromHost(hostname);
    if (extractedSubdomain) return { subdomain: extractedSubdomain };
    return { customDomain: hostname };
  }

  return null;
};

const schoolInclude = {
  currentSession: {
    include: { terms: true },
  },
};

const resolveSchool = async (req) => {
  const identifier = extractSchoolIdentifier(req);
  if (!identifier) return null;

  if (identifier.customDomain) {
    return prisma.school.findFirst({
      where: {
        customDomain: identifier.customDomain,
        isActive: true,
        customDomainVerified: true,
      },
      include: schoolInclude,
    });
  }

  if (identifier.subdomain) {
    return prisma.school.findFirst({
      where: {
        subdomain: identifier.subdomain,
        isActive: true,
      },
      include: schoolInclude,
    });
  }

  return null;
};

const detectSchool = async (req, res, next) => {
  try {
    const school = await resolveSchool(req);

    if (!school) {
      return res.status(404).json({ success: false, error: 'School not found for this domain or subdomain' });
    }

    req.school = serializeSchool(school);
    req.schoolId = school.id;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  detectSchool,
  extractSchoolIdentifier,
  resolveSchool,
};
