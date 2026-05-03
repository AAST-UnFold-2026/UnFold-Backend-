const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const User = require('./src/modules/user/models/User');
const Verification = require('./src/modules/verification/verification.model');

const NEW_COMPANY = {
  companyName: "Nexus Aerospace",
  email: "contact@nexusaero.com",
  industry: "Technology",
  status: "PENDING",
  website: "nexusaero.com",
  level: "+ Full",
  overview: "Nexus Aerospace is revolutionizing low-orbit satellite deployment with sustainable rockets.",
  companySize: "500+ employees",
  headquarters: "Houston, TX",
  specialties: "Aerospace, Satellite tech, Engineering",
  checklist: [
    { id: "c1", label: "Valid company email", description: "contact@nexusaero.com verified", status: "success" },
    { id: "c2", label: "Website exists & reachable", description: "nexusaero.com indexed", status: "success" },
    { id: "c3", label: "Documents uploaded", description: "Pending physical review", status: "pending" },
    { id: "c4", label: "Industry matches description", description: "Technology", status: "success" },
    { id: "c5", label: "No suspicious activity", description: "Clean record", status: "success" },
  ],
  history: []
};

const addCompany = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected...');

    // Delete if already exists to avoid duplicates
    const existingUser = await User.findOne({ email: NEW_COMPANY.email });
    if (existingUser) {
      await Verification.deleteMany({ companyId: existingUser._id });
      await User.deleteOne({ _id: existingUser._id });
      console.log('Cleaned up previous Nexus Aerospace data.');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('securepass123', salt);

    const user = await User.create({
      firstName: "Nexus",
      lastName: "Aerospace",
      email: NEW_COMPANY.email,
      password: hashedPassword,
      role: 'company',
      status: 'pending',
      industry: NEW_COMPANY.industry,
      website: NEW_COMPANY.website,
      overview: NEW_COMPANY.overview,
      companySize: NEW_COMPANY.companySize,
      headquarters: NEW_COMPANY.headquarters,
      specialties: NEW_COMPANY.specialties,
    });

    await Verification.create({
      companyId: user._id,
      status: NEW_COMPANY.status,
      level: NEW_COMPANY.level,
      checklist: NEW_COMPANY.checklist,
      history: NEW_COMPANY.history
    });

    console.log(`Successfully added a brand new company directly to the database: ${NEW_COMPANY.companyName}!`);
    process.exit();
  } catch (err) {
    console.error('Error adding new company:', err);
    process.exit(1);
  }
};

addCompany();
