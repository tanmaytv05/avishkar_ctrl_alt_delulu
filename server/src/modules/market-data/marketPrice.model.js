/**
 * MarketPrice model – stores government mandi reference prices (AGMARKNET / e-NAM / data.gov.in)
 * and applicable MSP reference records.
 */
import mongoose from 'mongoose';

const marketPriceSchema = new mongoose.Schema(
  {
    crop: { type: String, required: true, index: true },
    variety: { type: String, default: 'FAQ' },
    market: { type: String, required: true },
    district: { type: String, required: true },
    state: { type: String, required: true, index: true },
    minPrice: { type: Number, required: true },
    maxPrice: { type: Number, required: true },
    modalPrice: { type: Number, required: true },
    mspPrice: { type: Number, default: null },
    mspAgency: { type: String, default: '' },
    unit: { type: String, default: 'quintal' },
    priceDate: { type: Date, required: true },
    source: {
      type: String,
      required: true,
      default: 'AGMARKNET (Demo Reference Dataset)',
    },
    isSampleData: { type: Boolean, default: true },
  },
  { timestamps: true }
);

marketPriceSchema.index({ crop: 1, state: 1, priceDate: -1 });

const MarketPrice = mongoose.model('MarketPrice', marketPriceSchema);

export default MarketPrice;
