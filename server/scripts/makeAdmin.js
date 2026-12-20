import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';

const args = process.argv.slice(2);
const [name, email, password] = args;

if (!name || !email || !password) {
  console.error(
    'Usage: npm run make-admin -- "<name>" "<email>" "<password>"'
  );
  process.exit(1);
}

const main = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const existing = await User.findOne({ email });

    if (existing) {
      throw new Error(`A user with email ${email} already exists`);
    }

    await User.create({
      name,
      email,
      password,
      role: 'admin'
    });

    console.log(`Admin created: ${email}`);
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
