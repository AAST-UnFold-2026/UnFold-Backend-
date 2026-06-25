const User = require('../user/models/User');
const Education = require('../user/models/Education');
const Verification = require('../verification/verification.model');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../../utils/email');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

exports.register = async (req, res) => {
  try {
    const { 
      firstName, lastName, email, password, passwordConfirm, role,
      title, location, phone, linkedin, github, bio, school, skills, projects 
    } = req.body;
    
    if (!firstName || !email || !password) {
      return res.status(400).json({ error: 'validation_error', message: 'All fields required' });
    }
    if (password !== passwordConfirm) {
      return res.status(400).json({ error: 'validation_error', message: 'Passwords do not match' });
    }
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: 'validation_error', message: 'Email already registered' });
    }

    // Create user with profile fields
    const user = await User.create({ 
      firstName, lastName, email, password, role,
      title: title || '',
      location: location || '',
      phone: phone || '',
      linkedin: linkedin || '',
      github: github || '',
      bio: bio || '',
      skills: Array.isArray(skills) ? skills : [],
      projects: Array.isArray(projects) ? projects : []
    });

    // Create education if provided
    if (school) {
      await Education.create({
        userId: user._id,
        school: school,
        degree: '',
        fieldOfStudy: '',
        startMonth: '',
        startYear: '',
        endMonth: '',
        endYear: '',
        grade: '',
        activities: '',
        description: '',
        skills: []
      });
    }

    // Auto-create Verification profile for companies
    if (role === 'company') {
      await Verification.create({
        companyId: user._id,
        status: 'PENDING',
        level: 'Basic',
      });
      // Optionally update user status to pending
      user.status = 'pending';
      await user.save();
    }

    const token = generateToken(user._id);
    res.status(201).json({
      success: true,
      message: 'User registered',
      token,
      user: { id: user._id, firstName, lastName, email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'validation_error', message: 'Email and password required' });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'email_not_found', message: "Email doesn't exist" });
    }
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'wrong_password', message: 'Incorrect email or password.' });
    }
    const token = generateToken(user._id);
    res.status(200).json({
      success: true,
      message: 'Logged in',
      token,
      user: { 
        id: user._id, 
        firstName: user.firstName, 
        lastName: user.lastName, 
        email, 
        role: user.role,
        companyId: user.companyId || null,
        companyRole: user.companyRole || ''
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};

// ─── Admin Self-Profile ───────────────────────────────────────────────────────
exports.getAdminProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });
    res.status(200).json({
      success: true,
      profile: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone || '',
        bio: user.bio || '',
        title: user.title || '',
        location: user.location || '',
        avatarUrl: user.avatarUrl || null,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};

exports.updateAdminProfile = async (req, res) => {
  try {
    const allowed = ['firstName', 'lastName', 'phone', 'bio', 'title', 'location'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    // Handle email change — check uniqueness
    if (req.body.email && req.body.email !== req.user.email) {
      const existing = await User.findOne({ email: req.body.email.toLowerCase() });
      if (existing && existing._id.toString() !== req.user.id) {
        return res.status(400).json({ error: 'validation_error', message: 'Email is already in use' });
      }
      updates.email = req.body.email.toLowerCase();
    }

    if (updates.bio && updates.bio.length > 500) {
      return res.status(400).json({ error: 'validation_error', message: 'Bio must be 500 characters or fewer' });
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      profile: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone || '',
        bio: user.bio || '',
        title: user.title || '',
        location: user.location || '',
        avatarUrl: user.avatarUrl || null,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};

exports.checkEmail = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (user) {
      return res.status(200).json({ exists: true, message: 'Email already registered' });
    }
    res.status(200).json({ exists: false });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};
exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');

    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ error: 'unauthorized', message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};

exports.logout = async (req, res) => {
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};

// ─── Forgot Password ─────────────────────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'validation_error', message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    // Always return success to prevent email enumeration
    if (!user) {
      return res.status(200).json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
    }

    // Generate a random token and hash it before storing
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${rawToken}`;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 16px;">
        <h2 style="color: #a78bfa; font-size: 28px; margin-bottom: 8px;">Reset Your Password</h2>
        <p style="color: #a1a1aa; font-size: 16px; margin-bottom: 32px;">You requested a password reset for your UnFold account. Click the button below to set a new password. This link is valid for <strong style="color: #fff;">10 minutes</strong>.</p>
        <a href="${resetUrl}" style="display: inline-block; background: #7c3aed; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 50px; font-weight: 700; font-size: 14px; letter-spacing: 0.1em; text-transform: uppercase;">Reset Password</a>
        <p style="color: #52525b; font-size: 13px; margin-top: 32px;">If you didn't request this, you can safely ignore this email — your password will not change.</p>
        <hr style="border-color: #27272a; margin: 32px 0;" />
        <p style="color: #3f3f46; font-size: 12px;">UnFold Platform &mdash; Secure Password Reset</p>
      </div>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: 'UnFold — Password Reset Request',
        message: `Reset your password by visiting: ${resetUrl}`,
        html,
      });
    } catch (emailError) {
      console.warn('\n⚠️ SMTP Email Failed: Invalid Google App Password.');
      console.warn('🔗 TEST RESET LINK (Use this while SMTP is broken):');
      console.warn(resetUrl, '\n');
      // We don't return 500 here, so the frontend flow can still proceed during development
    }

    res.status(200).json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'server_error', message: 'An unexpected error occurred. Please try again.' });
  }
};

// ─── Newsletter Subscription ──────────────────────────────────────────────────
exports.subscribeNewsletter = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'validation_error', message: 'Email is required' });
    }

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #ffffff; padding: 40px; border-radius: 16px;">
        <h2 style="color: #a78bfa; font-size: 28px; margin-bottom: 8px;">Welcome to UnFold!</h2>
        <p style="color: #a1a1aa; font-size: 16px; margin-bottom: 32px;">You have successfully subscribed to the UnFold newsletter.</p>
        <p style="color: #a1a1aa; font-size: 16px; margin-bottom: 32px;">Stay tuned for the latest micro-internships, industry insights, and career-accelerating tips.</p>
        <hr style="border-color: #27272a; margin: 32px 0;" />
        <p style="color: #3f3f46; font-size: 12px;">UnFold Platform &mdash; Newsletter Subscription</p>
      </div>
    `;

    try {
      await sendEmail({
        email: email.toLowerCase(),
        subject: "UnFold — You're Subscribed!",
        message: "Welcome to the UnFold newsletter!",
        html,
      });
    } catch (emailError) {
      console.warn('\n⚠️ SMTP Email Failed: Invalid Google App Password.');
      console.warn('Newsletter subscription email not sent to', email);
    }

    res.status(200).json({ success: true, message: "Successfully subscribed!" });
  } catch (error) {
    console.error('Newsletter error:', error);
    res.status(500).json({ error: 'server_error', message: 'Failed to subscribe. Please try again.' });
  }
};


// ─── Reset Password ───────────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, passwordConfirm } = req.body;

    if (!password || !passwordConfirm) {
      return res.status(400).json({ error: 'validation_error', message: 'Password and confirmation are required' });
    }
    if (password !== passwordConfirm) {
      return res.status(400).json({ error: 'validation_error', message: 'Passwords do not match' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'validation_error', message: 'Password must be at least 6 characters' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ error: 'invalid_token', message: 'Reset link is invalid or has expired.' });
    }

    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.status(200).json({ success: true, message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'server_error', message: error.message });
  }
};
