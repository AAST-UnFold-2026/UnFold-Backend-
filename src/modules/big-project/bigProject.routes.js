const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../../middleware/auth');
const ctrl = require('./bigProject.controller');

// Enterprise RBAC Middleware
const requireEnterpriseManagement = (req, res, next) => {
  const { role, companyRole } = req.user;
  // If they are the main company admin, allow
  if (role === 'company') return next();
  
  // If they are a company member, check their specific role
  if (role === 'company_member') {
    const allowedRoles = ['product_owner', 'technical_lead', 'hr_manager', 'mentor'];
    if (companyRole && allowedRoles.includes(companyRole.toLowerCase())) {
      return next();
    }
  }
  
  return res.status(403).json({ 
    success: false, 
    message: 'Access Denied: Only Product Owners, Technical Leads, HR Managers, or Company Admins can manage Enterprise Big Projects.' 
  });
};

// Public-ish route: check phase 2 status (any authenticated user)
router.get('/phase2-status', protect, ctrl.checkPhase2Status);

// List & details (both students and company can access)
router.get('/', protect, ctrl.getBigProjects);
router.get('/:id', protect, ctrl.getBigProjectById);

// Student-only: apply
router.post('/:id/apply', protect, authorize('student'), ctrl.applyToBigProject);

// Company-only: create, update, manage (Protected by Enterprise RBAC)
router.post('/', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.createBigProject);
router.patch('/:id', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.updateBigProject);
router.patch('/:id/applications/:appId', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.reviewApplication);
router.post('/:id/activate', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.activateProject);

// Team management routes
router.delete('/:id/team-members/:studentId', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.removeTeamMember);
router.patch('/:id/team-members/:studentId/role', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.reassignTeamMemberRole);

// Project completion & progress
router.post('/:id/complete', protect, authorize('company', 'company_member'), requireEnterpriseManagement, ctrl.completeProject);
router.get('/:id/progress', protect, ctrl.getTeamProgress);

module.exports = router;
