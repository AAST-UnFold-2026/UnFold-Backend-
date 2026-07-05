const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../../middleware/auth');
const upload = require('../../../middleware/upload');

const profileCtrl = require('../controllers/profile.controller');
const skillsCtrl = require('../controllers/skills.controller');
const educationCtrl = require('../controllers/education.controller');
const experienceCtrl = require('../controllers/experience.controller');
const coursesCtrl = require('../controllers/courses.controller');
const volunteeringCtrl = require('../controllers/volunteering.controller');
const certsCtrl = require('../controllers/certifications.controller');
const rankCtrl = require('../controllers/rank.controller');
const uploadCv = require('../../../middleware/uploadCv');
const languagesCtrl = require('../controllers/languages.controller');
const militaryCtrl = require('../controllers/military.controller');
const publicCtrl = require('../controllers/public-profile.controller');
const badgeCtrl = require('../controllers/badge.controller');

// All profile routes require authentication
router.use(protect);

router.get('/public/:id', authorize('company', 'company_member', 'student', 'admin'), publicCtrl.getPublicProfile);

// Multer error handler
const handleUpload = (req, res, next) => {
  upload.single('avatar')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'file_too_large', message: 'Avatar file must be 5 MB or smaller' });
      }
      if (err.status === 422) {
        return res.status(422).json({ error: 'invalid_file_type', message: err.message });
      }
      return res.status(500).json({ error: 'upload_error', message: err.message });
    }
    next();
  });
};

const handleCvUpload = (req, res, next) => {
  uploadCv.single('cv')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'file_too_large', message: 'CV file must be 10 MB or smaller' });
      }
      if (err.status === 422) {
        return res.status(422).json({ error: 'invalid_file_type', message: err.message });
      }
      return res.status(500).json({ error: 'upload_error', message: err.message });
    }
    next();
  });
};

// ── Profile (contact + avatar) — accessible by students, companies, and members ──
router.get('/', authorize('student', 'company', 'company_member'), profileCtrl.getProfile);
router.put('/', authorize('student', 'company', 'company_member'), profileCtrl.updateProfile);
router.post('/avatar', authorize('student', 'company', 'company_member', 'admin'), handleUpload, profileCtrl.uploadAvatar);
router.delete('/avatar', authorize('student', 'company', 'company_member', 'admin'), profileCtrl.deleteAvatar);
router.post('/cv', authorize('student'), handleCvUpload, profileCtrl.uploadCv);
router.delete('/cv', authorize('student'), profileCtrl.deleteCv);

// ── Skills (student only) ──
router.get('/skills', authorize('student'), skillsCtrl.getSkills);
router.put('/skills', authorize('student'), skillsCtrl.updateSkills);

// ── Profile Projects (student only) ──
router.get('/projects', authorize('student'), profileCtrl.getProjects);
router.put('/projects', authorize('student'), profileCtrl.updateProjects);

// ── Education (student only) ──
router.get('/education', authorize('student'), educationCtrl.getEducation);
router.put('/education', authorize('student'), educationCtrl.updateEducation);
router.delete('/education/:id', authorize('student'), educationCtrl.deleteEducation);

// ── Experience (student only) ──
router.get('/experience', authorize('student'), experienceCtrl.getExperience);
router.put('/experience', authorize('student'), experienceCtrl.updateExperience);
router.delete('/experience/:id', authorize('student'), experienceCtrl.deleteExperience);

// ── Courses (student only) ──
router.get('/courses', authorize('student'), coursesCtrl.getCourses);
router.put('/courses', authorize('student'), coursesCtrl.updateCourses);
router.delete('/courses/:id', authorize('student'), coursesCtrl.deleteCourse);

// ── Volunteering (student only) ──
router.get('/volunteering', authorize('student'), volunteeringCtrl.getVolunteering);
router.put('/volunteering', authorize('student'), volunteeringCtrl.updateVolunteering);
router.delete('/volunteering/:id', authorize('student'), volunteeringCtrl.deleteVolunteering);

// ── Certifications (student only) ──
router.get('/certifications', authorize('student'), certsCtrl.getCertifications);
router.put('/certifications', authorize('student'), certsCtrl.updateCertifications);
router.delete('/certifications/:id', authorize('student'), certsCtrl.deleteCertification);

// ── Languages (student only) ──
router.get('/languages', authorize('student'), languagesCtrl.getLanguages);
router.post('/languages', authorize('student'), languagesCtrl.createLanguage);
router.put('/languages', authorize('student'), languagesCtrl.updateLanguages);

// ── Military (student only) ──
router.get('/military', authorize('student'), militaryCtrl.getMilitary);
router.post('/military', authorize('student'), militaryCtrl.createMilitary);
router.put('/military', authorize('student'), militaryCtrl.updateMilitary);

// ── Rank (student only) ──
router.get('/rank', authorize('student'), rankCtrl.getRank);
router.post('/rank/increment', authorize('student'), rankCtrl.incrementRank);
router.post('/rank/reset', authorize('student'), rankCtrl.resetRank);

// ── Badges (student + company view) ──
router.get('/badges', authorize('student'), badgeCtrl.getMyBadges);
router.get('/badges/:userId', authorize('company', 'company_member'), badgeCtrl.getUserBadges);

module.exports = router;
