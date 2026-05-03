const User = require('../user/models/User');
const Education = require('../user/models/Education');
const Verification = require('../verification/verification.model');
const jwt = require('jsonwebtoken');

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
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
    }
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid credentials' });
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
