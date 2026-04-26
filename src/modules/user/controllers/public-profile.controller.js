const User = require('../models/User');
const Education = require('../models/Education');
const Experience = require('../models/Experience');
const Certification = require('../models/Certification');
const Language = require('../models/Language');
const Military = require('../models/Military');

const toAbsoluteUrl = (req, assetPath) => {
  if (!assetPath) return null;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${req.protocol}://${req.get('host')}${normalized}`;
};

exports.getPublicProfile = async (req, res) => {
  try {
    const userId = req.params.id;
    
    // 1. Fetch Basic User Info
    const user = await User.findById(userId).select('-password');
    if (!user) return res.status(404).json({ error: 'not_found', message: 'User not found' });

    // 2. Aggregate Professional Dossier
    const [education, experience, certifications, languages, military] = await Promise.all([
      Education.find({ userId }).sort({ startYear: -1 }),
      Experience.find({ userId }).sort({ startYear: -1 }),
      Certification.find({ userId }).sort({ issueYear: -1 }),
      Language.find({ userId }),
      Military.find({ userId })
    ]);

    // 3. Construct Unified Response
    res.json({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.bio || '',
      title: user.title || '',
      location: user.location || '',
      phone: user.phone || '',
      email: user.email,
      linkedin: user.linkedin || '',
      github: user.github || '',
      avatarUrl: toAbsoluteUrl(req, user.avatarUrl),
      industry: user.industry || '',
      overview: user.overview || '',
      website: user.website || '',
      cvUrl: toAbsoluteUrl(req, user.cvUrl),
      skills: user.skills || [],
      projects: user.projects || [],
      education,
      experience,
      certifications,
      languages,
      military
    });
  } catch (err) {
    console.error('getPublicProfile Error:', err);
    res.status(500).json({ error: 'server_error', message: err.message });
  }
};
