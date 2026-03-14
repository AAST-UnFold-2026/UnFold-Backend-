require('dotenv').config();
const mongoose = require('mongoose');

const User = require('../src/modules/user/models/User');
const Project = require('../src/modules/project/project.model');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const users = await User.find({ projects: { $exists: true, $ne: [] } }).select('_id projects');
  let inserted = 0;

  for (const user of users) {
    await Project.deleteMany({ owner: user._id, source: 'profile' });

    const docs = (user.projects || [])
      .map((p) => ({
        title: (p.name || '').trim(),
        description: (p.description || 'Imported from profile projects').trim() || 'Imported from profile projects',
        repoUrl: (p.repoUrl || '').trim(),
        deploymentUrl: (p.deploymentUrl || '').trim(),
        topTechnology: (p.topTechnology || '').trim(),
        source: 'profile',
        owner: user._id,
        members: [{ userId: user._id, role: 'owner' }],
        status: 'completed',
        progress: 100,
        tags: ['profile', 'ats'],
      }))
      .filter((d) => d.title && d.repoUrl);

    if (docs.length) {
      await Project.insertMany(docs);
      inserted += docs.length;
    }
  }

  console.log(JSON.stringify({ usersProcessed: users.length, inserted }, null, 2));
  await mongoose.disconnect();
})().catch(async (err) => {
  console.error(err);
  try {
    await mongoose.disconnect();
  } catch (e) {
    // ignore disconnect errors
  }
  process.exit(1);
});
