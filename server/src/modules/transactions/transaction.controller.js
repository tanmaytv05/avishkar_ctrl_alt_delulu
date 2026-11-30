/**
 * Transaction controller – view farmer/buyer deals and auto-generated invoices.
 */
import Transaction from './transaction.model.js';
import Invoice from './invoice.model.js';
import { Shipment } from '../logistics/logistics.model.js';
import { generateInvoiceAndShipmentForTransaction } from './invoice.service.js';

/** GET /api/transactions/my – Get logged-in user's transactions with linked invoice & shipment */
export const getMyTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({
      $or: [{ farmer: req.user.id }, { buyer: req.user.id }],
    })
      .populate('farmer', 'name state district')
      .populate('buyer', 'name state district')
      .populate('listing', 'cropName category variety location')
      .sort({ createdAt: -1 })
      .lean();

    const txnIds = transactions.map((t) => t._id);
    const [invoices, shipments] = await Promise.all([
      Invoice.find({ transaction: { $in: txnIds } }).lean(),
      Shipment.find({ transaction: { $in: txnIds } }).lean(),
    ]);

    const invMap = new Map(invoices.map((i) => [String(i.transaction), i]));
    const shpMap = new Map(shipments.map((s) => [String(s.transaction), s]));

    const enriched = transactions.map((t) => ({
      ...t,
      invoice: invMap.get(String(t._id)) || null,
      shipment: shpMap.get(String(t._id)) || null,
    }));

    res.json({
      success: true,
      data: { transactions: enriched },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/transactions/:id/invoice – Get (or auto-generate) invoice for a transaction */
export const getTransactionInvoice = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id).populate('listing');
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const isParty =
      transaction.farmer.toString() === req.user.id ||
      transaction.buyer.toString() === req.user.id ||
      req.user.role === 'admin';

    if (!isParty) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    let invoice = await Invoice.findOne({ transaction: transaction._id })
      .populate('farmer', 'name mobile state district village')
      .populate('buyer', 'name mobile state district')
      .populate('shipment');

    if (!invoice) {
      await generateInvoiceAndShipmentForTransaction(transaction, transaction.listing);
      invoice = await Invoice.findOne({ transaction: transaction._id })
        .populate('farmer', 'name mobile state district village')
        .populate('buyer', 'name mobile state district')
        .populate('shipment');
    }

    res.json({
      success: true,
      data: { invoice },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/transactions/:id – Get single transaction */
export const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('farmer', 'name state district village')
      .populate('buyer', 'name state district')
      .populate('listing')
      .populate('auction');

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    const isParty =
      transaction.farmer._id.toString() === req.user.id ||
      transaction.buyer._id.toString() === req.user.id ||
      req.user.role === 'admin';

    if (!isParty) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({
      success: true,
      data: { transaction },
    });
  } catch (error) {
    next(error);
  }
};
