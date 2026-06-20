const About = require('./about.model');

// Seed data based on screenshots
const seedData = {
  mission: "Our mission is to help fresh graduates gain real-world experience through meaningful micro-internship opportunities — turning classroom theory into verified, on-the-job proof.",
  futureVision: "Connecting startups and graduates through meaningful experiences that accelerate career growth — at scale, verified, and built for the next generation of engineers.",
  engineers: [
    {
      name: "Mounir Amir",
      role: "Co-Founder",
      profession: "Software Engineer",
      initials: "MA",
      colorClass: "bg-violet-600",
      skills: ["Backend Architecture", "System Design", "Problem Solving"]
    },
    {
      name: "Farah Hesham",
      role: "Co-Founder",
      profession: "Software Engineer",
      initials: "FH",
      colorClass: "bg-violet-400",
      skills: ["Frontend Development", "UI/UX Design", "Problem Solving"]
    },
    {
      name: "Rana Said",
      role: "Co-Founder",
      profession: "Software Engineer",
      initials: "RS",
      colorClass: "bg-indigo-500",
      skills: ["Product Strategy", "API Design", "Problem Solving"]
    },
    {
      name: "Mayar Essam",
      role: "Co-Founder",
      profession: "Software Engineer",
      initials: "ME",
      colorClass: "bg-blue-500",
      skills: ["Data Engineering", "Cloud Infrastructure", "Problem Solving"]
    },
    {
      name: "Mohamed Hesham",
      role: "Co-Founder",
      profession: "Software Engineer",
      initials: "MH",
      colorClass: "bg-amber-500",
      skills: ["Mobile Development", "DevOps", "Problem Solving"]
    },
    {
      name: "Mustafa Nasser",
      role: "Co-Founder",
      profession: "Software Engineer",
      initials: "MN",
      colorClass: "bg-rose-500",
      skills: ["Security & Auth", "Database Design", "Problem Solving"]
    }
  ],
  timeline: [
    {
      commitHash: "c0f9c12",
      title: "Started as students",
      description: "Six engineers, one shared frustration with the internship hunt."
    },
    {
      commitHash: "7b11dc4",
      title: "Identified the problem",
      description: "Graduates lack proof of work; companies lack visibility into real skill."
    },
    {
      commitHash: "a814e08",
      title: "Designed the solution",
      description: "Micro-internships: small, real, verifiable units of work."
    },
    {
      commitHash: "110f27f1",
      title: "Built the platform",
      description: "UnFold went live - connecting graduates with companies, one task at a time."
    }
  ],
  values: [
    {
      title: "Innovation",
      description: "Creating new opportunities for future professionals."
    },
    {
      title: "Collaboration",
      description: "Building bridges between students, graduates, and companies."
    },
    {
      title: "Growth",
      description: "Helping every engineer level up through real, applied work."
    },
    {
      title: "Accessibility",
      description: "Making meaningful experience available to everyone, everywhere."
    }
  ],
  stats: {
    foundersCount: 6,
    engineersCount: 6,
    missionStatus: "active",
    innovationLevel: "high"
  }
};

/**
 * @desc    Get About Us data
 * @route   GET /api/about
 * @access  Public
 */
exports.getAboutData = async (req, res, next) => {
  try {
    let about = await About.findOne();

    // Seed database if empty
    if (!about) {
      about = await About.create(seedData);
      console.log('🌱 Seeded About Us data.');
    }

    res.status(200).json({
      success: true,
      data: about
    });
  } catch (error) {
    next(error);
  }
};
