/**
 * Transaction controller & routes – view farmer/buyer deals.
 */
import Transaction from './transaction.model.js';

/** GET /api/transactions/my – Get logged-in user's transactions */
export const getMyTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({
      $or: [{ farmer: req.user.id }, { buyer: req.user.id }],
    })
      .populate('farmer', 'name state district')
      .populate('buyer', 'name state district')
      .populate('listing', 'cropName category variety location')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { transactions },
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
