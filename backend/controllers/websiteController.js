const prisma = require('../db/prisma');
const { buckets, deleteObject, slugify, uploadBuffer } = require('../config/supabaseStorage');
const { createAuditLog } = require('../utils/auditLog');
const { sanitizeHtml } = require('../utils/sanitizeHtml');
const { serializeSession, serializeAnnouncement } = require('../utils/prismaAdapters');

const allowedTemplates = new Set(['classic', 'modern', 'community']);
const allowedStatuses = new Set(['draft', 'published']);

const normalizeSlug = (value = '') => {
  const raw = String(value || '').trim().toLowerCase();
  if (!raw || raw === '/') return '/';
  return `/${raw.replace(/^\/+|\/+$/g, '').replace(/[^a-z0-9/-]+/g, '-').replace(/-+/g, '-')}`;
};

const postSlugFrom = (value = '') =>
  slugify(value).replace(/\.+/g, '-').replace(/-+/g, '-') || `post-${Date.now()}`;

const getUserId = (req) => req.user?.id || req.user?._id || null;

const defaultSettingsFor = (school) => ({
  schoolId: school.id,
  templateId: 'modern',
  isPublished: false,
  headline: school.name ? `Welcome to ${school.name}` : 'Welcome to our school',
  intro: school.aboutUs || 'A complete school website managed directly from the admin portal.',
  primaryAction: 'Apply for admission',
  announcement: '',
  facebook: '',
  instagram: '',
  x: '',
  metaTitle: school.name ? `${school.name} - Official Website` : 'School Website',
  metaDescription: 'Official website for school news, admissions, academics, events, and parent updates.',
});

const settingsInclude = {
  school: {
    select: {
      id: true,
      name: true,
      subdomain: true,
      customDomain: true,
      customDomainVerified: true,
      domainStatus: true,
      logo: true,
      primaryColor: true,
      secondaryColor: true,
      motto: true,
      address: true,
      phone: true,
      email: true,
      aboutUs: true,
      currentTerm: true,
      currentSession: {
        include: { terms: true },
      },
    },
  },
};

const postInclude = {
  author: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  },
};

const HOME_CUSTOM_FIELDS = [
  'sections',
  'principal',
  'faqs',
  'testimonials',
  'stats',
  'academics',
  'admissions',
  'gallery',
  'themeConfig',
  'primaryColor',
  'heroImageUrl',
  'sectionStyles',
  'customBlocks',
];

const SETTINGS_FIELDS = [
  'headline',
  'intro',
  'primaryAction',
  'announcement',
  'facebook',
  'instagram',
  'x',
  'metaTitle',
  'metaDescription',
];

const serializeSettings = (settings, homePage = null, { includeDraft = false } = {}) => {
  const homeBlocks =
    homePage && typeof homePage.blocks === 'object' && homePage.blocks !== null && !Array.isArray(homePage.blocks)
      ? homePage.blocks
      : {};

  const draftBlocks =
    includeDraft && homeBlocks.draft && typeof homeBlocks.draft === 'object' && !Array.isArray(homeBlocks.draft)
      ? homeBlocks.draft
      : null;

  const activeBlocks = draftBlocks ? { ...homeBlocks, ...draftBlocks } : homeBlocks;

  return {
    _id: settings.id,
    schoolId: settings.schoolId,
    templateId: draftBlocks?.templateId || settings.templateId,
    isPublished: settings.isPublished,
    hasUnpublishedChanges: Boolean(homeBlocks.draft),
    draftUpdatedAt: homeBlocks.draftUpdatedAt || null,
    headline: draftBlocks?.headline !== undefined ? draftBlocks.headline : settings.headline,
    intro: draftBlocks?.intro !== undefined ? draftBlocks.intro : settings.intro,
    primaryAction: draftBlocks?.primaryAction !== undefined ? draftBlocks.primaryAction : settings.primaryAction,
    announcement: draftBlocks?.announcement !== undefined ? draftBlocks.announcement : settings.announcement,
    facebook: draftBlocks?.facebook !== undefined ? draftBlocks.facebook : settings.facebook,
    instagram: draftBlocks?.instagram !== undefined ? draftBlocks.instagram : settings.instagram,
    x: draftBlocks?.x !== undefined ? draftBlocks.x : settings.x,
    metaTitle: draftBlocks?.metaTitle !== undefined ? draftBlocks.metaTitle : settings.metaTitle,
    metaDescription: draftBlocks?.metaDescription !== undefined ? draftBlocks.metaDescription : settings.metaDescription,
    // Rich blocks and customizable properties persisted in homePage blocks
    sections: activeBlocks.sections || undefined,
    principal: activeBlocks.principal || undefined,
    faqs: activeBlocks.faqs || undefined,
    testimonials: activeBlocks.testimonials || undefined,
    stats: activeBlocks.stats || undefined,
    academics: activeBlocks.academics || undefined,
    admissions: activeBlocks.admissions || undefined,
    gallery: activeBlocks.gallery || undefined,
    themeConfig: activeBlocks.themeConfig || undefined,
    heroImageUrl: activeBlocks.heroImageUrl || undefined,
    sectionStyles: activeBlocks.sectionStyles || undefined,
    customBlocks: activeBlocks.customBlocks || undefined,
    primaryColor: activeBlocks.primaryColor || (settings.school ? settings.school.primaryColor : undefined),
    school: settings.school
      ? {
          _id: settings.school.id,
          name: settings.school.name,
          subdomain: settings.school.subdomain,
          customDomain: settings.school.customDomain,
          customDomainVerified: settings.school.customDomainVerified,
          domainStatus: String(settings.school.domainStatus || '').toLowerCase(),
          logo: settings.school.logo,
          primaryColor: settings.school.primaryColor,
          secondaryColor: settings.school.secondaryColor,
          motto: settings.school.motto,
          address: settings.school.address,
          phone: settings.school.phone,
          email: settings.school.email,
          aboutUs: settings.school.aboutUs,
          currentTerm: settings.school.currentTerm,
          currentSession: settings.school.currentSession ? serializeSession(settings.school.currentSession) : null,
        }
      : null,
    createdAt: settings.createdAt,
    updatedAt: settings.updatedAt,
  };
};

const serializePage = (page) => {
  let contentHtml = '';
  let content = null;
  if (page.blocks && typeof page.blocks === 'object' && !Array.isArray(page.blocks)) {
    if (typeof page.blocks.html === 'string') contentHtml = page.blocks.html;
    else if (typeof page.blocks.contentHtml === 'string') contentHtml = page.blocks.contentHtml;
    if (page.blocks.content || page.blocks.json) content = page.blocks.content || page.blocks.json;
  }

  return {
    _id: page.id,
    title: page.title,
    slug: page.slug,
    summary: page.summary || '',
    blocks: Array.isArray(page.blocks) ? page.blocks : [],
    contentHtml,
    content,
    status: page.status,
    publishedAt: page.publishedAt,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
  };
};

const serializePost = (post) => ({
  _id: post.id,
  title: post.title,
  slug: post.slug,
  category: post.category,
  excerpt: post.excerpt || '',
  content: post.content || {},
  contentHtml: post.contentHtml || '',
  featuredImageUrl: post.featuredImageUrl || '',
  status: post.status,
  publishedAt: post.publishedAt,
  author: post.author
    ? {
        _id: post.author.id,
        firstName: post.author.firstName,
        lastName: post.author.lastName,
        email: post.author.email,
      }
    : null,
  createdAt: post.createdAt,
  updatedAt: post.updatedAt,
});

const serializeMedia = (media) => ({
  _id: media.id,
  name: media.name,
  type: media.type,
  purpose: media.purpose,
  path: media.path,
  publicUrl: media.publicUrl,
  altText: media.altText,
  fileSize: media.fileSize,
  contentType: media.contentType,
  createdAt: media.createdAt,
  updatedAt: media.updatedAt,
});

const getOrCreateSettings = async (schoolId) => {
  const existing = await prisma.websiteSettings.findUnique({
    where: { schoolId },
    include: settingsInclude,
  });
  if (existing) return existing;

  const school = await prisma.school.findUnique({ where: { id: schoolId } });
  return prisma.websiteSettings.create({
    data: defaultSettingsFor(school || { id: schoolId, name: '' }),
    include: settingsInclude,
  });
};

const seedDefaultPages = async (schoolId) => {
  const count = await prisma.websitePage.count({ where: { schoolId } });
  if (count > 0) return;

  const pages = [
    { title: 'Home', slug: '/', status: 'published', summary: 'School homepage' },
    { title: 'About Us', slug: '/about', status: 'draft', summary: 'Tell families about your school.' },
    { title: 'Academics', slug: '/academics', status: 'draft', summary: 'Show academic programs and classes.' },
    { title: 'Admissions', slug: '/admissions', status: 'draft', summary: 'Explain admissions requirements and next steps.' },
    { title: 'Contact', slug: '/contact', status: 'published', summary: 'Help families contact the school.' },
  ];

  await prisma.websitePage.createMany({
    data: pages.map((page) => ({
      schoolId,
      ...page,
      blocks: [],
      publishedAt: page.status === 'published' ? new Date() : null,
    })),
    skipDuplicates: true,
  });
};

exports.getWebsite = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    await seedDefaultPages(schoolId);
    const [settings, pages, posts, media, sessions, announcements] = await Promise.all([
      getOrCreateSettings(schoolId),
      prisma.websitePage.findMany({ where: { schoolId }, orderBy: [{ slug: 'asc' }] }),
      prisma.websitePost.findMany({ where: { schoolId }, include: postInclude, orderBy: { updatedAt: 'desc' } }),
      prisma.websiteMedia.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' }, take: 60 }),
      prisma.session.findMany({
        where: { schoolId },
        include: { terms: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.announcement.findMany({
        where: { schoolId, isPublished: true },
        include: {
          publishedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
        orderBy: { publishedAt: 'desc' },
        take: 10,
      }),
    ]);

    const homePage = pages.find((p) => p.slug === '/');

    res.status(200).json({
      success: true,
      data: {
        settings: serializeSettings(settings, homePage, { includeDraft: true }),
        pages: pages.map(serializePage),
        posts: posts.map(serializePost),
        media: media.map(serializeMedia),
        sessions: sessions.map(serializeSession),
        announcements: announcements.map(serializeAnnouncement),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const mode = req.body.mode === 'draft' ? 'draft' : req.body.mode === 'discard' ? 'discard' : 'publish';
    const payload = {};
    SETTINGS_FIELDS.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) payload[field] = req.body[field] || '';
    });
    if (Object.prototype.hasOwnProperty.call(req.body, 'isPublished')) payload.isPublished = Boolean(req.body.isPublished);
    if (req.body.templateId && allowedTemplates.has(req.body.templateId)) payload.templateId = req.body.templateId;

    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    let homePage = await prisma.websitePage.findUnique({
      where: { schoolId_slug: { schoolId, slug: '/' } },
    });

    const existingBlocks =
      homePage && typeof homePage.blocks === 'object' && homePage.blocks !== null && !Array.isArray(homePage.blocks)
        ? homePage.blocks
        : {};

    if (mode === 'discard') {
      const nextBlocks = { ...existingBlocks };
      delete nextBlocks.draft;
      delete nextBlocks.draftUpdatedAt;

      if (homePage) {
        homePage = await prisma.websitePage.update({
          where: { id: homePage.id },
          data: { blocks: nextBlocks },
        });
      }

      const settings = await getOrCreateSettings(schoolId);
      return res.status(200).json({
        success: true,
        data: serializeSettings(settings, homePage, { includeDraft: true }),
        message: 'Unpublished draft discarded',
      });
    }

    if (mode === 'draft') {
      const prevDraft =
        existingBlocks.draft && typeof existingBlocks.draft === 'object' && !Array.isArray(existingBlocks.draft)
          ? existingBlocks.draft
          : {};
      const nextDraft = { ...prevDraft, ...payload };
      HOME_CUSTOM_FIELDS.forEach((field) => {
        if (req.body[field] !== undefined) {
          nextDraft[field] = req.body[field];
        }
      });

      const nextBlocks = {
        ...existingBlocks,
        draft: nextDraft,
        draftUpdatedAt: new Date().toISOString(),
      };

      homePage = await prisma.websitePage.upsert({
        where: { schoolId_slug: { schoolId, slug: '/' } },
        create: {
          schoolId,
          title: 'Home',
          slug: '/',
          summary: 'School homepage',
          status: 'published',
          publishedAt: new Date(),
          blocks: nextBlocks,
        },
        update: { blocks: nextBlocks },
      });

      const settings = await getOrCreateSettings(schoolId);
      await createAuditLog(req, 'SAVE_WEBSITE_DRAFT', { templateId: nextDraft.templateId || settings.templateId });

      return res.status(200).json({
        success: true,
        data: serializeSettings(settings, homePage, { includeDraft: true }),
        message: 'Draft saved without affecting live website',
      });
    }

    // Publish mode: persist settings and homePage blocks, and clear pending draft
    const mergedDraft =
      existingBlocks.draft && typeof existingBlocks.draft === 'object' && !Array.isArray(existingBlocks.draft)
        ? existingBlocks.draft
        : {};

    const publishSettingsPayload = { ...payload };
    SETTINGS_FIELDS.forEach((field) => {
      if (publishSettingsPayload[field] === undefined && mergedDraft[field] !== undefined) {
        publishSettingsPayload[field] = mergedDraft[field];
      }
    });
    if (publishSettingsPayload.templateId === undefined && mergedDraft.templateId && allowedTemplates.has(mergedDraft.templateId)) {
      publishSettingsPayload.templateId = mergedDraft.templateId;
    }

    const settings = await prisma.websiteSettings.upsert({
      where: { schoolId },
      create: { ...defaultSettingsFor(school || { id: schoolId, name: '' }), ...publishSettingsPayload },
      update: publishSettingsPayload,
      include: settingsInclude,
    });

    const nextBlocks = { ...existingBlocks };
    delete nextBlocks.draft;
    delete nextBlocks.draftUpdatedAt;

    HOME_CUSTOM_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        nextBlocks[field] = req.body[field];
      } else if (mergedDraft[field] !== undefined) {
        nextBlocks[field] = mergedDraft[field];
      }
    });

    homePage = await prisma.websitePage.upsert({
      where: { schoolId_slug: { schoolId, slug: '/' } },
      create: {
        schoolId,
        title: 'Home',
        slug: '/',
        summary: 'School homepage',
        status: 'published',
        publishedAt: new Date(),
        blocks: nextBlocks,
      },
      update: {
        blocks: nextBlocks,
      },
    });

    await createAuditLog(req, 'UPDATE_WEBSITE_SETTINGS', {
      isPublished: settings.isPublished,
      templateId: settings.templateId,
    });

    res.status(200).json({
      success: true,
      data: serializeSettings(settings, homePage, { includeDraft: true }),
      message: 'Website published successfully',
    });
  } catch (err) {
    next(err);
  }
};

exports.savePage = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const status = allowedStatuses.has(req.body.status) ? req.body.status : 'draft';
    let blocks = req.body.blocks;
    if (req.body.contentHtml || req.body.content) {
      const prevBlocks = typeof blocks === 'object' && blocks !== null && !Array.isArray(blocks) ? blocks : {};
      const cleanHtml = req.body.contentHtml ? sanitizeHtml(req.body.contentHtml) : sanitizeHtml(prevBlocks.html || '');
      blocks = {
        ...prevBlocks,
        html: cleanHtml,
        json: req.body.content || prevBlocks.json || {},
      };
    }

    const data = {
      schoolId,
      title: req.body.title,
      slug: normalizeSlug(req.body.slug),
      summary: req.body.summary || '',
      blocks: blocks !== undefined ? blocks : [],
      status,
      publishedAt: status === 'published' ? new Date() : null,
    };

    const page = req.params.id
      ? await prisma.websitePage.updateMany({ where: { id: req.params.id, schoolId }, data }).then(async (result) => {
          if (!result.count) return null;
          return prisma.websitePage.findFirst({ where: { id: req.params.id, schoolId } });
        })
      : await prisma.websitePage.create({ data });

    if (!page) return res.status(404).json({ success: false, error: 'Website page not found' });

    await createAuditLog(req, req.params.id ? 'UPDATE_WEBSITE_PAGE' : 'CREATE_WEBSITE_PAGE', {
      pageId: page.id,
      slug: page.slug,
      status: page.status,
    });

    res.status(req.params.id ? 200 : 201).json({ success: true, data: serializePage(page), message: 'Website page saved' });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ success: false, error: 'A website page already uses this slug' });
    }
    next(err);
  }
};

exports.deletePage = async (req, res, next) => {
  try {
    const result = await prisma.websitePage.deleteMany({ where: { id: req.params.id, schoolId: req.user.schoolId } });
    if (!result.count) return res.status(404).json({ success: false, error: 'Website page not found' });
    await createAuditLog(req, 'DELETE_WEBSITE_PAGE', { pageId: req.params.id });
    res.status(200).json({ success: true, message: 'Website page deleted' });
  } catch (err) {
    next(err);
  }
};

exports.savePost = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const status = allowedStatuses.has(req.body.status) ? req.body.status : 'draft';
    const slug = req.body.slug ? postSlugFrom(req.body.slug) : postSlugFrom(req.body.title);
    const data = {
      schoolId,
      title: req.body.title,
      slug,
      category: req.body.category || 'News',
      excerpt: req.body.excerpt || '',
      content: req.body.content || {},
      contentHtml: sanitizeHtml(req.body.contentHtml || ''),
      featuredImageUrl: req.body.featuredImageUrl || null,
      status,
      publishedAt: status === 'published' ? new Date() : null,
    };

    const post = req.params.id
      ? await prisma.websitePost.updateMany({ where: { id: req.params.id, schoolId }, data }).then(async (result) => {
          if (!result.count) return null;
          return prisma.websitePost.findFirst({ where: { id: req.params.id, schoolId }, include: postInclude });
        })
      : await prisma.websitePost.create({ data: { ...data, authorId: getUserId(req) }, include: postInclude });

    if (!post) return res.status(404).json({ success: false, error: 'Website article not found' });

    await createAuditLog(req, req.params.id ? 'UPDATE_WEBSITE_POST' : 'CREATE_WEBSITE_POST', {
      postId: post.id,
      slug: post.slug,
      status: post.status,
    });

    res.status(req.params.id ? 200 : 201).json({ success: true, data: serializePost(post), message: 'Website article saved' });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ success: false, error: 'A website article already uses this slug' });
    }
    next(err);
  }
};

exports.deletePost = async (req, res, next) => {
  try {
    const result = await prisma.websitePost.deleteMany({ where: { id: req.params.id, schoolId: req.user.schoolId } });
    if (!result.count) return res.status(404).json({ success: false, error: 'Website article not found' });
    await createAuditLog(req, 'DELETE_WEBSITE_POST', { postId: req.params.id });
    res.status(200).json({ success: true, message: 'Website article deleted' });
  } catch (err) {
    next(err);
  }
};

exports.uploadMedia = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    if (!req.file) return res.status(400).json({ success: false, error: 'Please select an image to upload' });
    if (!req.file.mimetype || !req.file.mimetype.startsWith('image/')) {
      return res.status(400).json({ success: false, error: 'Only image uploads are supported' });
    }

    const extension = req.file.originalname?.includes('.') ? req.file.originalname.split('.').pop().toLowerCase() : 'jpg';
    const purpose = req.body.purpose || 'general';
    const uploaded = await uploadBuffer({
      bucket: buckets.websiteMedia,
      objectPath: `schools/${schoolId}/website/${purpose}/${Date.now()}-${slugify(req.file.originalname || `image.${extension}`)}`,
      buffer: req.file.buffer,
      contentType: req.file.mimetype,
      upsert: false,
    });

    const media = await prisma.websiteMedia.create({
      data: {
        schoolId,
        uploadedById: getUserId(req),
        name: req.file.originalname || `website-image.${extension}`,
        type: 'image',
        purpose,
        path: uploaded.path,
        publicUrl: uploaded.publicUrl,
        altText: req.body.altText || '',
        fileSize: req.file.size || 0,
        contentType: req.file.mimetype,
      },
    });

    await createAuditLog(req, 'UPLOAD_WEBSITE_MEDIA', {
      mediaId: media.id,
      purpose: media.purpose,
      fileSize: media.fileSize,
    });

    res.status(201).json({ success: true, data: serializeMedia(media), message: 'Website image uploaded' });
  } catch (err) {
    next(err);
  }
};

exports.updateMedia = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const data = {};
    if (req.body.purpose !== undefined) data.purpose = req.body.purpose || 'general';
    if (req.body.altText !== undefined) data.altText = req.body.altText || '';

    const updated = await prisma.websiteMedia.updateMany({
      where: { id, schoolId },
      data,
    });
    if (!updated.count) {
      return res.status(404).json({ success: false, error: 'Media item not found' });
    }

    const media = await prisma.websiteMedia.findFirst({ where: { id, schoolId } });
    res.status(200).json({ success: true, data: serializeMedia(media), message: 'Media metadata updated' });
  } catch (err) {
    next(err);
  }
};

exports.deleteMedia = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const media = await prisma.websiteMedia.findFirst({
      where: { id, schoolId },
    });
    if (!media) {
      return res.status(404).json({ success: false, error: 'Media item not found' });
    }

    if (media.path) {
      await deleteObject({ bucket: buckets.websiteMedia, objectPath: media.path }).catch((err) => {
        console.warn('Supabase media delete skipped:', err.message);
      });
    }

    await prisma.websiteMedia.deleteMany({ where: { id, schoolId } });
    await createAuditLog(req, 'DELETE_WEBSITE_MEDIA', { mediaId: id, name: media.name });
    res.status(200).json({ success: true, message: 'Media deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getPublicWebsiteMeta = async (req, res, next) => {
  try {
    const schoolId = req.schoolId;
    const [settings, homePage] = await Promise.all([
      getOrCreateSettings(schoolId),
      prisma.websitePage.findUnique({ where: { schoolId_slug: { schoolId, slug: '/' } } }),
    ]);

    if (!settings.isPublished) {
      return res.status(404).json({ success: false, error: 'Website not published' });
    }

    const serialized = serializeSettings(settings, homePage, { includeDraft: false });
    const title = serialized.metaTitle || serialized.school?.name || 'School Website';
    const description = serialized.metaDescription || serialized.intro || '';
    const image = serialized.heroImageUrl || serialized.school?.logo || '';
    const escapeHtml = (v = '') =>
      String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  ${image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  ${image ? `<meta name="twitter:image" content="${escapeHtml(image)}" />` : ''}
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(description)}</p>
</body>
</html>`);
  } catch (err) {
    next(err);
  }
};

exports.getPublicWebsite = async (req, res, next) => {
  try {
    const schoolId = req.schoolId;
    const [settings, pages, posts, media, sessions, announcements] = await Promise.all([
      getOrCreateSettings(schoolId),
      prisma.websitePage.findMany({ where: { schoolId, status: 'published' }, orderBy: [{ slug: 'asc' }] }),
      prisma.websitePost.findMany({
        where: { schoolId, status: 'published' },
        include: postInclude,
        orderBy: { publishedAt: 'desc' },
        take: 20,
      }),
      prisma.websiteMedia.findMany({ where: { schoolId }, orderBy: { createdAt: 'desc' }, take: 30 }),
      prisma.session.findMany({
        where: { schoolId },
        include: { terms: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.announcement.findMany({
        where: { schoolId, isPublished: true },
        include: {
          publishedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
        orderBy: { publishedAt: 'desc' },
        take: 10,
      }),
    ]);

    if (!settings.isPublished) {
      return res.status(404).json({ success: false, error: 'This school website is not published yet' });
    }

    const homePage = pages.find((p) => p.slug === '/') || (await prisma.websitePage.findUnique({
      where: { schoolId_slug: { schoolId, slug: '/' } },
    }));

    res.status(200).json({
      success: true,
      data: {
        settings: serializeSettings(settings, homePage, { includeDraft: false }),
        pages: pages.map(serializePage),
        posts: posts.map(serializePost),
        media: media.map(serializeMedia),
        sessions: sessions.map(serializeSession),
        announcements: announcements.map(serializeAnnouncement),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.submitInquiry = async (req, res, next) => {
  try {
    const schoolId = req.schoolId;
    if (!schoolId) {
      return res.status(400).json({ success: false, error: 'School could not be identified' });
    }

    const { name, email, phone, subject, message } = req.body || {};
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: 'Name, email, and message are required fields.' });
    }

    // Persist inquiry to database
    await prisma.websiteInquiry.create({
      data: {
        schoolId,
        name,
        email,
        phone: phone || '',
        subject: subject || 'General Inquiry',
        message,
        status: 'new',
      },
    });

    const adminUsers = await prisma.user.findMany({
      where: { schoolId, role: 'ADMIN' },
      select: { id: true },
    });

    if (adminUsers.length > 0) {
      await prisma.notification.createMany({
        data: adminUsers.map((user) => ({
          schoolId,
          userId: user.id,
          title: `Website Inquiry: ${subject || 'General Contact Form'}`,
          message: `From: ${name} <${email}> ${phone ? `(Phone: ${phone})` : ''}\n\n${message}`,
        })),
      });
    }

    res.status(200).json({
      success: true,
      message: 'Thank you! Your message has been received and the administration will get back to you shortly.',
    });
  } catch (err) {
    next(err);
  }
};

const parseAdmissionDetails = (message = '') => {
  const details = {};
  const lines = String(message || '').split('\n');
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (!val) continue;
    if (key === 'student') details.studentName = val;
    else if (key === 'class/level applied') details.classApplied = val;
    else if (key === 'parent/guardian') details.parentName = val;
    else if (key === 'previous school') details.previousSchool = val;
  }
  return Object.keys(details).length > 0 ? details : null;
};

exports.getInquiries = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { status } = req.query;
    const where = { schoolId };
    if (status && status !== 'all') {
      where.status = status;
    }
    const inquiries = await prisma.websiteInquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.status(200).json({
      success: true,
      data: inquiries.map((item) => ({
        _id: item.id,
        name: item.name,
        email: item.email,
        phone: item.phone || '',
        subject: item.subject || '',
        message: item.message,
        admissionData: parseAdmissionDetails(item.message),
        status: item.status,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateInquiryStatus = async (req, res, next) => {
  try {
    const schoolId = req.user.schoolId;
    const { id } = req.params;
    const { status } = req.body;
    const allowedInquiryStatuses = new Set(['new', 'contacted', 'enrolled', 'archived']);
    if (!allowedInquiryStatuses.has(status)) {
      return res.status(400).json({ success: false, error: 'Invalid inquiry status' });
    }

    const updated = await prisma.websiteInquiry.updateMany({
      where: { id, schoolId },
      data: { status },
    });

    if (!updated.count) {
      return res.status(404).json({ success: false, error: 'Inquiry not found' });
    }

    const inquiry = await prisma.websiteInquiry.findFirst({ where: { id, schoolId } });
    res.status(200).json({
      success: true,
      data: {
        _id: inquiry.id,
        name: inquiry.name,
        email: inquiry.email,
        phone: inquiry.phone || '',
        subject: inquiry.subject || '',
        message: inquiry.message,
        status: inquiry.status,
        createdAt: inquiry.createdAt,
        updatedAt: inquiry.updatedAt,
      },
      message: 'Inquiry status updated',
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteInquiry = async (req, res, next) => {
  try {
    const result = await prisma.websiteInquiry.deleteMany({
      where: { id: req.params.id, schoolId: req.user.schoolId },
    });
    if (!result.count) {
      return res.status(404).json({ success: false, error: 'Inquiry not found' });
    }
    res.status(200).json({ success: true, message: 'Inquiry deleted' });
  } catch (err) {
    next(err);
  }
};


