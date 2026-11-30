/**
 * Demo Seed Script (`npm run seed`)
 * Creates clearly labelled demonstration accounts and reference data for the Hackathon scenario:
 * - Farmer A: Shivamogga, Karnataka (Kannada)
 * - Buyer B: Jaipur, Rajasthan (Hindi)
 * - Buyer C: Pune, Maharashtra (Marathi)
 * - Demo Admin: 9999999999
 */
import connectDB from '../config/db.js';
import '../config/env.js';
import User from '../modules/users/user.model.js';
import FarmerProfile from '../modules/farmers/farmerProfile.model.js';
import BuyerProfile from '../modules/buyers/buyerProfile.model.js';
import { ensureSeedMarketPrices } from '../modules/market-data/marketData.service.js';

const seedDemo = async () => {
  await connectDB();

  // 1. Farmer A (Shivamogga, Karnataka, Kannada)
  let farmer = await User.findOne({ mobile: '9876543210' });
  if (!farmer) {
    farmer = await User.create({
      name: 'Ramesh Kumar (Demo Farmer)',
      mobile: '9876543210',
      role: 'farmer',
      state: 'Karnataka',
      district: 'Shivamogga',
      village: 'Thirthahalli',
      preferredLanguage: 'kn',
      isVerified: true,
      profileCompleted: true,
    });
  }
  await FarmerProfile.findOneAndUpdate(
    { user: farmer._id },
    {
      $setOnInsert: {
        farmSizeAcres: 5.5,
        farmingType: 'organic',
        irrigationType: 'drip',
        primaryCrops: ['Maize', 'Areca Nut'],
      },
    },
    { upsert: true }
  );

  // 2. Buyer 1 (Jaipur, Rajasthan, Hindi)
  let buyer1 = await User.findOne({ mobile: '9876543211' });
  if (!buyer1) {
    buyer1 = await User.create({
      name: 'Vikram Traders (Demo Buyer)',
      mobile: '9876543211',
      role: 'buyer',
      state: 'Rajasthan',
      district: 'Jaipur',
      preferredLanguage: 'hi',
      isVerified: true,
      profileCompleted: true,
    });
  }
  await BuyerProfile.findOneAndUpdate(
    { user: buyer1._id },
    {
      $setOnInsert: {
        businessName: 'Vikram Agro Exports (Demo)',
        buyerType: 'wholesaler',
        preferredCrops: ['Maize', 'Wheat'],
        operatingStates: ['Rajasthan', 'Karnataka'],
        verificationStatus: 'verified',
      },
    },
    { upsert: true }
  );

  // 3. Admin Account (Demo)
  let admin = await User.findOne({ mobile: '9999999999' });
  if (!admin) {
    admin = await User.create({
      name: 'AgriConnect Admin (Demo)',
      mobile: '9999999999',
      role: 'admin',
      state: 'Karnataka',
      district: 'Bengaluru',
      preferredLanguage: 'en',
      isVerified: true,
      profileCompleted: true,
    });
  }

  // 4. Reference Market Prices
  await ensureSeedMarketPrices();

  console.log('✅ Demo seed complete!');
  console.log('   Farmer (kn) : 9876543210');
  console.log('   Buyer  (hi) : 9876543211');
  console.log('   Admin       : 9999999999');
  process.exit(0);
};

seedDemo().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
