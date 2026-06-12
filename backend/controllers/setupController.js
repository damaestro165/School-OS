const prisma = require('../db/prisma');
const { buckets, slugify, uploadBuffer } = require('../config/supabaseStorage');
const {
  buildSessionTermsInput,
  hashPassword,
  serializeClass,
  serializeSchool,
  signJwt,
  toClassLevelEnum,
  toDomainStatusEnum,
  toTermEnum,
  toUserRoleEnum,
} = require('../utils/prismaAdapters');

const reservedSubdomains = ['www', 'app', 'api', 'admin', 'portal', 'mail', 'schoolos'];

const schoolInclude = {
  currentSession: {
    include: { terms: true },
  },
};

exports.checkSubdomain = async (req, res, next) => {
  try {
    const { subdomain } = req.params;
    const cleanSubdomain = String(subdomain || '').toLowerCase().trim();

    if (!/^[a-z0-9-]+$/.test(cleanSubdomain) || cleanSubdomain.length < 3) {
      return res.status(400).json({
        success: false,
        available: false,
        error: 'Subdomain must be at least 3 characters, lowercase letters, numbers, and hyphens only',
      });
    }

    if (reservedSubdomains.includes(cleanSubdomain)) {
      return res.status(400).json({ success: false, available: false, error: 'This subdomain is reserved' });
    }

    const existing = await prisma.school.findUnique({ where: { subdomain: cleanSubdomain } });
    res.status(200).json({ success: true, available: !existing, subdomain: cleanSubdomain });
  } catch (err) {
    next(err);
  }
};

exports.registerSchool = async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      password,
      schoolName,
      subdomain,
      customDomain,
      address,
      schoolPhone,
      schoolEmail,
    } = req.body;

    const cleanSubdomain = String(subdomain || '').toLowerCase().trim();
    const cleanCustomDomain = customDomain ? String(customDomain).toLowerCase().trim() : null;
    const normalizedEmail = String(email || '').toLowerCase().trim();

    if (reservedSubdomains.includes(cleanSubdomain)) {
      return res.status(400).json({ success: false, error: 'This subdomain is reserved' });
    }

    const [existingSchool, existingCustomDomain] = await Promise.all([
      prisma.school.findUnique({ where: { subdomain: cleanSubdomain } }),
      cleanCustomDomain ? prisma.school.findFirst({ where: { customDomain: cleanCustomDomain } }) : Promise.resolve(null),
    ]);

    if (existingSchool) {
      return res.status(400).json({ success: false, error: 'This subdomain is already taken' });
    }

    if (existingCustomDomain) {
      return res.status(400).json({ success: false, error: 'This custom domain is already in use' });
    }

    const { school, user } = await prisma.$transaction(async (tx) => {
      const createdSchool = await tx.school.create({
        data: {
          name: schoolName,
          subdomain: cleanSubdomain,
          customDomain: cleanCustomDomain,
          domainStatus: cleanCustomDomain ? toDomainStatusEnum('pending_verification') : toDomainStatusEnum('subdomain_only'),
          address: address || '',
          phone: schoolPhone || '',
          email: schoolEmail || '',
        },
        include: schoolInclude,
      });

      const createdUser = await tx.user.create({
        data: {
          schoolId: createdSchool.id,
          firstName,
          lastName,
          email: normalizedEmail,
          phone: phone || '',
          passwordHash: await hashPassword(password),
          role: toUserRoleEnum('admin'),
        },
        include: {
          school: {
            include: {
              currentSession: {
                include: { terms: true },
              },
            },
          },
          subjectLinks: { include: { subject: true } },
          assignedClassLinks: { include: { class: true } },
        },
      });

      return { school: createdSchool, user: createdUser };
    });

    const token = signJwt(user);

    res.status(201).json({
      success: true,
      token,
      data: {
        school: serializeSchool(school),
        user: {
          _id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: 'admin',
          school: serializeSchool(user.school),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateBranding = async (req, res, next) => {
  try {
    const { primaryColor, secondaryColor, motto } = req.body;
    const schoolId = req.user.schoolId;

    const updateData = {};
    if (primaryColor) updateData.primaryColor = primaryColor;
    if (secondaryColor) updateData.secondaryColor = secondaryColor;
    if (motto !== undefined) updateData.motto = motto;

      if (req.file) {
        try {
          if (!req.file.buffer) {
            return res.status(400).json({
              success: false,
              error: 'Uploaded logo buffer was not received. Restart the backend and try again.',
            });
          }
          const extension = req.file.originalname?.includes('.')
            ? req.file.originalname.split('.').pop().toLowerCase()
            : 'png';
          const uploaded = await uploadBuffer({
            bucket: buckets.schoolAssets,
            objectPath: `schools/${schoolId}/logo.${slugify(extension) || 'png'}`,
            buffer: req.file.buffer,
            contentType: req.file.mimetype || 'image/png',
            upsert: true,
          });
          updateData.logo = uploaded.publicUrl;
        } catch (uploadErr) {
          console.error('Supabase logo upload error:', uploadErr.message);
        }
      }

    const school = await prisma.school.update({
      where: { id: schoolId },
      data: updateData,
      include: schoolInclude,
    });

    res.status(200).json({ success: true, data: serializeSchool(school), message: 'Branding updated successfully' });
  } catch (err) {
    next(err);
  }
};

exports.configureAcademic = async (req, res, next) => {
  try {
    const { sessionName, currentTerm, classes, subjects } = req.body;
    const schoolId = req.user.schoolId;
    const resolvedSessionName = String(sessionName || '').trim() || `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`;

    if (!/^\d{4}\/\d{4}$/.test(resolvedSessionName)) {
      return res.status(400).json({ success: false, error: 'Academic session must use yyyy/yyyy format, for example 2026/2027' });
    }

    const [startYear, endYear] = resolvedSessionName.split('/').map(Number);
    if (endYear !== startYear + 1) {
      return res.status(400).json({ success: false, error: 'Academic session years must be consecutive, for example 2026/2027' });
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.session.updateMany({
        where: { schoolId },
        data: { isActive: false },
      });

      const session = await tx.session.create({
        data: {
          schoolId,
          name: resolvedSessionName,
          isActive: true,
          terms: {
            create: buildSessionTermsInput([
              { name: 'First Term' },
              { name: 'Second Term' },
              { name: 'Third Term' },
            ]),
          },
        },
        include: { terms: true },
      });

      const createdClasses = [];
      if (Array.isArray(classes)) {
        for (const cls of classes) {
          try {
            const createdClass = await tx.class.create({
              data: {
                schoolId,
                name: cls.name,
                level: toClassLevelEnum(cls.level),
              },
            });
            createdClasses.push(createdClass);
          } catch (error) {
            if (error.code !== 'P2002') throw error;
          }
        }
      }

      if (Array.isArray(subjects)) {
        for (const subject of subjects) {
          try {
            await tx.subject.create({
              data: {
                schoolId,
                name: subject,
              },
            });
          } catch (error) {
            if (error.code !== 'P2002') throw error;
          }
        }
      }

      const school = await tx.school.update({
        where: { id: schoolId },
        data: {
          currentSessionId: session.id,
          currentTerm: toTermEnum(currentTerm || 'First Term'),
          setupComplete: true,
        },
        include: schoolInclude,
      });

      return { school, session, classes: createdClasses };
    });

    res.status(200).json({
      success: true,
      data: {
        school: serializeSchool(result.school),
        session: {
          _id: result.session.id,
          name: result.session.name,
          isActive: result.session.isActive,
          terms: result.session.terms.map((term) => ({
            _id: term.id,
            name: term.name === 'FIRST_TERM' ? 'First Term' : term.name === 'SECOND_TERM' ? 'Second Term' : 'Third Term',
            startDate: term.startDate,
            endDate: term.endDate,
          })),
        },
        classes: result.classes.map(serializeClass),
      },
      message: 'Academic configuration saved successfully',
    });
  } catch (err) {
    next(err);
  }
};
