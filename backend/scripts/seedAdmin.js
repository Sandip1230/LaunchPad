import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env');
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email }).select('+password');

    if (existing) {
      existing.role = 'admin';
      existing.post = 'Lead';
      if (!existing.password) existing.password = ADMIN_PASSWORD;
      await existing.save();
      console.log(`Admin account ready: ${existing.email}`);
    } else {
      await User.create({
        name: ADMIN_NAME,
        email,
        password: ADMIN_PASSWORD,
        role: 'admin',
        post: 'Lead',
      });
      console.log(`Admin created: ${ADMIN_EMAIL}`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();