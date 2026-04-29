const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load env vars
dotenv.config();

const User = require('./src/modules/user/models/User');
const Verification = require('./src/modules/verification/verification.model');

// Mock Data
const MOCK_COMPANIES = [
  {
    companyName: "TechNova Inc.",
    email: "hr@technova.com",
    industry: "Technology",
    status: "PENDING",
    website: "technova.com",
    level: "+ Full",
    overview: "TechNova is a leading provider of innovative cloud solutions, focusing on scalable infrastructure for startups.",
    companySize: "51-200 employees",
    headquarters: "San Francisco, CA",
    specialties: "Cloud Computing, Infrastructure, SaaS",
    checklist: [
      { id: "c1", label: "Valid company email", description: "hr@technova.com — domain matches website + Trusted", status: "success" },
      { id: "c2", label: "Website exists & reachable", description: "technova.com — live and indexed", status: "success" },
      { id: "c3", label: "Documents uploaded", description: "Business reg. + Tax doc + Company ID", status: "success" },
      { id: "c4", label: "Industry matches description", description: "Technology — confirmed from registration", status: "success" },
      { id: "c5", label: "No suspicious activity", description: "1 previous rejected attempt — review carefully", status: "warning" },
    ],
    history: []
  },
  {
    companyName: "GreenHive Co.",
    email: "contact@greenhive.io",
    industry: "Marketing",
    status: "APPROVED",
    website: "greenhive.io",
    level: "+ Full",
    overview: "GreenHive specializes in eco-friendly digital marketing strategies for sustainable brands.",
    companySize: "11-50 employees",
    headquarters: "Austin, TX",
    specialties: "Digital Marketing, SEO, Sustainability",
    checklist: [
      { id: "c1", label: "Valid company email", description: "Verified", status: "success" },
      { id: "c2", label: "Website exists & reachable", description: "Verified", status: "success" },
      { id: "c3", label: "Documents uploaded", description: "Verified", status: "success" },
      { id: "c4", label: "Industry matches description", description: "Verified", status: "success" },
      { id: "c5", label: "No suspicious activity", description: "Clean record", status: "success" },
    ],
    history: [
      { status: "APPROVED", note: "All docs valid - 3 tasks posted since", adminName: "Sara" }
    ]
  },
  {
    companyName: "FinexGroup",
    email: "admin@finexgroup.com", // changed to standard email to avoid User validation clashes if any, originally admin@gmail.com
    industry: "Finance",
    status: "PENDING",
    website: "",
    level: "Basic",
    overview: "FinexGroup is a financial technology company aiming to democratize investing.",
    companySize: "1-10 employees",
    headquarters: "New York, NY",
    specialties: "Fintech, Trading, Blockchain",
    checklist: [
      { id: "c1", label: "Valid company email", description: "admin@gmail.com — Generic email provider used", status: "error" },
      { id: "c2", label: "Website exists & reachable", description: "No website provided", status: "error" },
      { id: "c3", label: "Documents uploaded", description: "Business reg. uploaded", status: "success" },
      { id: "c4", label: "Industry matches description", description: "Finance — loosely matches", status: "warning" },
      { id: "c5", label: "No suspicious activity", description: "New registration, no history", status: "pending" },
    ],
    history: []
  },
  {
    companyName: "Volta Labs",
    email: "ops@voltalabs.ai",
    industry: "AI / Tech",
    status: "PENDING",
    website: "voltalabs.ai",
    level: "+ Full",
    overview: "Volta Labs develops AI-driven automation tools for enterprise logistics.",
    companySize: "201-500 employees",
    headquarters: "Boston, MA",
    specialties: "AI, Logistics, Enterprise",
    checklist: [
      { id: "c1", label: "Valid company email", description: "Verified", status: "success" },
      { id: "c2", label: "Website exists & reachable", description: "Verified", status: "success" },
      { id: "c3", label: "Documents uploaded", description: "Pending review", status: "pending" },
      { id: "c4", label: "Industry matches description", description: "Verified", status: "success" },
      { id: "c5", label: "No suspicious activity", description: "Clean record", status: "success" },
    ],
    history: []
  },
  {
    companyName: "Pixelform",
    email: "hello@pixelform.design",
    industry: "Design",
    status: "REJECTED",
    website: "pixelform.design",
    level: "Basic",
    overview: "Pixelform is a boutique design agency crafting premium digital experiences.",
    companySize: "11-50 employees",
    headquarters: "London, UK",
    specialties: "UI/UX, Branding, Web Design",
    checklist: [
      { id: "c1", label: "Valid company email", description: "Verified", status: "success" },
      { id: "c2", label: "Website exists & reachable", description: "Verified", status: "success" },
      { id: "c3", label: "Documents uploaded", description: "Missing critical tax docs", status: "error" },
      { id: "c4", label: "Industry matches description", description: "Verified", status: "success" },
      { id: "c5", label: "No suspicious activity", description: "Clean record", status: "success" },
    ],
    history: [
      { status: "REJECTED", note: "Missing business registration", adminName: "Omar" }
    ]
  },
  {
    companyName: "Streamr Analytics",
    email: "team@streamr.com",
    industry: "Data / Tech",
    status: "PENDING",
    website: "streamr.com",
    level: "+ Full",
    overview: "Streamr Analytics provides real-time data streaming infrastructure.",
    companySize: "51-200 employees",
    headquarters: "Seattle, WA",
    specialties: "Data Engineering, Streaming, Analytics",
    checklist: [
      { id: "c1", label: "Valid company email", description: "Verified", status: "success" },
      { id: "c2", label: "Website exists & reachable", description: "Verified", status: "success" },
      { id: "c3", label: "Documents uploaded", description: "Pending review", status: "pending" },
      { id: "c4", label: "Industry matches description", description: "Verified", status: "success" },
      { id: "c5", label: "No suspicious activity", description: "Clean record", status: "success" },
    ],
    history: []
  }
];

const seedVerifications = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected...');

    // Delete existing records generated by this script
    const emails = MOCK_COMPANIES.map(c => c.email);
    const usersToDelete = await User.find({ email: { $in: emails } });
    const userIds = usersToDelete.map(u => u._id);

    await Verification.deleteMany({ companyId: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    console.log('Cleaned up old mock verifications and users.');

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    for (const company of MOCK_COMPANIES) {
      // Split name for firstName / lastName
      const nameParts = company.companyName.split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || '';

      const user = await User.create({
        firstName,
        lastName,
        email: company.email,
        password: hashedPassword,
        role: 'company',
        status: company.status === 'APPROVED' ? 'active' : 'pending',
        industry: company.industry,
        website: company.website,
        overview: company.overview,
        companySize: company.companySize,
        headquarters: company.headquarters,
        specialties: company.specialties,
      });

      await Verification.create({
        companyId: user._id,
        status: company.status,
        level: company.level,
        checklist: company.checklist,
        history: company.history
      });
      console.log(`Seeded company & verification for ${company.companyName}`);
    }

    console.log('Seeding completed successfully!');
    process.exit();
  } catch (err) {
    console.error('Error seeding verifications:', err);
    process.exit(1);
  }
};

seedVerifications();
