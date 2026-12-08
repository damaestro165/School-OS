const express = require('express');
const multer = require('multer');
const { protect, authorize } = require('../middleware/auth');
const { detectSchool } = require('../middleware/detectSchool');
const { validate } = require('../middleware/validation');
const { websiteValidators } = require('../validators');
const {
  deleteInquiry,
  deleteMedia,
  deletePage,
  deletePost,
  getInquiries,
  getPublicWebsite,
  getPublicWebsiteMeta,
  getWebsite,
  savePage,
  savePost,
  submitInquiry,
  updateInquiryStatus,
  updateMedia,
  updateSettings,
  uploadMedia,
} = require('../controllers/websiteController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.get('/public', detectSchool, getPublicWebsite);
router.get('/public/meta', detectSchool, getPublicWebsiteMeta);
router.post('/public/inquiry', detectSchool, ...validate(websiteValidators.submitInquiry), submitInquiry);

router.use(protect, authorize('admin'));
router.get('/', getWebsite);
router.put('/', ...validate(websiteValidators.updateSettings), updateSettings);
router.get('/inquiries', getInquiries);
router.put('/inquiries/:id', updateInquiryStatus);
router.delete('/inquiries/:id', deleteInquiry);
router.post('/pages', ...validate(websiteValidators.savePage), savePage);
router.put('/pages/:id', ...validate([...websiteValidators.idParam, ...websiteValidators.savePage]), savePage);
router.delete('/pages/:id', ...validate(websiteValidators.idParam), deletePage);
router.post('/posts', ...validate(websiteValidators.savePost), savePost);
router.put('/posts/:id', ...validate([...websiteValidators.idParam, ...websiteValidators.savePost]), savePost);
router.delete('/posts/:id', ...validate(websiteValidators.idParam), deletePost);
router.post('/media', upload.single('file'), ...validate(websiteValidators.mediaMeta), uploadMedia);
router.put('/media/:id', ...validate([...websiteValidators.idParam, ...websiteValidators.mediaMeta]), updateMedia);
router.delete('/media/:id', ...validate(websiteValidators.idParam), deleteMedia);

module.exports = router;

