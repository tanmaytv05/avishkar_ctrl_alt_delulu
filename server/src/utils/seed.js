/**
 * Reference Data Seed Script (`npm run seed`)
 * Seeds baseline AGMARKNET market prices without creating demo user accounts.
 */
import connectDB from '../config/db.js';
import '../config/env.js';
import { ensureSeedMarketPrices } from '../modules/market-data/marketData.service.js';

const seedReferenceData = async () => {
  await connectDB();
  await ensureSeedMarketPrices();
  console.log('✅ Reference market price seed complete (no demo accounts created).');
  process.exit(0);
};

seedReferenceData().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
