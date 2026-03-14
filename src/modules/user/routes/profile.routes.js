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
const languagesCtrl = require('../controllers/languages.controller');
const militaryCtrl = require('../controllers/military.controller');

// All profile routes require authentication + student role
router.use(protect);
router.use(authorize('student'));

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

// ── Profile (contact + avatar) ──
router.get('/', profileCtrl.getProfile);
router.put('/', profileCtrl.updateProfile);
router.post('/avatar', handleUpload, profileCtrl.uploadAvatar);
router.delete('/avatar', profileCtrl.deleteAvatar);

// ── Skills ──
router.get('/skills', skillsCtrl.getSkills);
router.put('/skills', skillsCtrl.updateSkills);

// ── Profile Projects (ATS fallback) ──
router.get('/projects', profileCtrl.getProjects);
router.put('/projects', profileCtrl.updateProjects);

// ── Education ──
router.get('/education', educationCtrl.getEducation);
router.put('/education', educationCtrl.updateEducation);
router.delete('/education/:id', educationCtrl.deleteEducation);

// ── Experience ──
router.get('/experience', experienceCtrl.getExperience);
router.put('/experience', experienceCtrl.updateExperience);
router.delete('/experience/:id', experienceCtrl.deleteExperience);

// ── Courses ──
router.get('/courses', coursesCtrl.getCourses);
router.put('/courses', coursesCtrl.updateCourses);
router.delete('/courses/:id', coursesCtrl.deleteCourse);

// ── Volunteering ──
router.get('/volunteering', volunteeringCtrl.getVolunteering);
router.put('/volunteering', volunteeringCtrl.updateVolunteering);
router.delete('/volunteering/:id', volunteeringCtrl.deleteVolunteering);

// ── Certifications ──
router.get('/certifications', certsCtrl.getCertifications);
router.put('/certifications', certsCtrl.updateCertifications);
router.delete('/certifications/:id', certsCtrl.deleteCertification);

// ── Languages ──
router.get('/languages', languagesCtrl.getLanguages);
router.post('/languages', languagesCtrl.createLanguage);
router.put('/languages', languagesCtrl.updateLanguages);

// ── Military ──
router.get('/military', militaryCtrl.getMilitary);
router.post('/military', militaryCtrl.createMilitary);
router.put('/military', militaryCtrl.updateMilitary);

// ── Rank ──
router.get('/rank', rankCtrl.getRank);
router.post('/rank/increment', rankCtrl.incrementRank);
router.post('/rank/reset', rankCtrl.resetRank);

module.exports = router;
