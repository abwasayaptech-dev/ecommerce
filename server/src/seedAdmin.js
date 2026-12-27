require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Settings = require('./models/Settings');

const seedAdmin = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing in .env');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@hellobarbies.pk';
    const adminPassword = process.env.ADMIN_PASSWORD || 'HelloBarbies@2026';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log('Admin user already exists:');
      console.log(`Email: ${adminEmail}`);
      console.log('Password: (already set in database)');
    } else {
      await User.create({
        name: 'Hello Barbies Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        isActive: true,
      });

      console.log('First Admin User Created Successfully!');
      console.log('--------------------------------------');
      console.log(`Email:    ${adminEmail}`);
      console.log(`Password: ${adminPassword}`);
      console.log('--------------------------------------');
      console.log('Please change this password after logging in.');
    }

    // Ensure default Settings document exists
    const existingSettings = await Settings.findOne();
    if (!existingSettings) {
      await Settings.create({});
      console.log('Default store settings initialized.');
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed Error:', error.stack);   // <-- sirf yeh line badli
    process.exit(1);
  }
};

seedAdmin();