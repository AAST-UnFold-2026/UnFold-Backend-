const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI).then(async () => {
  console.log('Connected to DB');
  await mongoose.connection.db.collection('abouts').deleteMany({});
  console.log('Deleted abouts collection');
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
