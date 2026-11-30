/**
 * Auction controller – stock-market-style live bidding engine.
 * Enforces atomic concurrency checks, seller consent before sale, and audit trails.
 */
import { v4 as uuidv4 } from 'uuid';
import Auction from './auction.model.js';
import Bid from '../bids/bid.model.js';
import CropListing from '../listings/listing.model.js';
import Transaction from '../transactions/transaction.model.js';
import { generateInvoiceAndShipmentForTransaction } from '../transactions/invoice.service.js';

/** POST /api/auctions – Farmer launches an auction for an AVAILABLE listing */
export const createAuction = async (req, res, next) => {
  try {
    const { listingId, startingPrice, minBidIncrement, startTime, endTime } = req.body;

    const listing = await CropListing.findOneAndUpdate(
      {
        _id: listingId,
        farmer: req.user.id,
        status: 'AVAILABLE',
      },
      { $set: { status: 'ACTIVE_AUCTION' } },
      { new: true }
    );

    if (!listing) {
      return res.status(409).json({
        success: false,
        message: 'Listing not found, not owned by you, or not AVAILABLE for auction',
      });
    }

    const start = startTime ? new Date(startTime) : new Date();
    const end = new Date(endTime);

    if (Number.isNaN(end.getTime()) || end <= start) {
      // Revert listing status
      await CropListing.findByIdAndUpdate(listingId, { $set: { status: 'AVAILABLE' } });
      return res.status(400).json({
        success: false,
        message: 'Auction end time must be after start time',
      });
    }

    const resolvedStartPrice = Number(startingPrice) || listing.minimumAcceptablePrice;

    const auction = await Auction.create({
      listing: listing._id,
      farmer: req.user.id,
      startingPrice: resolvedStartPrice,
      minBidIncrement: Number(minBidIncrement) || 25,
      startTime: start,
      endTime: end,
      status: start > new Date() ? 'SCHEDULED' : 'ACTIVE',
      auditTrail: [
        {
          action: 'AUCTION_CREATED',
          actor: req.user.id,
          details: `Starting price ₹${resolvedStartPrice}/${listing.unit}, min increment ₹${Number(minBidIncrement) || 25}`,
        },
      ],
    });

    const populated = await Auction.findById(auction._id)
      .populate('listing')
      .populate('farmer', 'name state district isVerified');

    res.status(201).json({
      success: true,
      message: 'Live auction created successfully',
      data: { auction: populated },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/auctions – Browse auctions */
export const getAuctions = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 12 } = req.query;
    const filter = {};
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $in: ['ACTIVE', 'SCHEDULED'] };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [auctions, total] = await Promise.all([
      Auction.find(filter)
        .populate('listing')
        .populate('farmer', 'name state district isVerified')
        .populate('highestBidder', 'name state district')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Auction.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        auctions,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/auctions/:id – Get auction detail + order-book bids */
export const getAuctionById = async (req, res, next) => {
  try {
    const auction = await Auction.findById(req.params.id)
      .populate('listing')
      .populate('farmer', 'name state district village preferredLanguage isVerified')
      .populate('highestBidder', 'name state district');

    if (!auction) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    const bids = await Bid.find({ auction: auction._id })
      .populate('buyer', 'name state district isVerified')
      .sort({ amountPerUnit: -1, createdAt: -1 });

    res.json({
      success: true,
      data: { auction, bids },
    });
  } catch (error) {
    next(error);
  }
};

/** GET /api/auctions/:id/bids – Get bid history */
export const getAuctionBids = async (req, res, next) => {
  try {
    const bids = await Bid.find({ auction: req.params.id })
      .populate('buyer', 'name state district isVerified')
      .sort({ amountPerUnit: -1, createdAt: -1 });

    res.json({
      success: true,
      data: { bids },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auctions/:id/bids – Place a competitive bid.
 * Uses optimistic concurrency control on currentHighestBid to prevent race conditions.
 */
export const placeBid = async (req, res, next) => {
  try {
    const { amountPerUnit, deliveryTerms, notes, idempotencyKey } = req.body;
    const bidAmount = Number(amountPerUnit);

    // Duplicate request check via idempotencyKey
    if (idempotencyKey) {
      const existingBid = await Bid.findOne({ idempotencyKey });
      if (existingBid) {
        return res.status(200).json({
          success: true,
          message: 'Duplicate bid request ignored (idempotent)',
          data: { bid: existingBid },
        });
      }
    }

    const auction = await Auction.findById(req.params.id).populate('listing');
    if (!auction) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    if (auction.farmer.toString() === req.user.id) {
      return res.status(403).json({ success: false, message: 'Farmers cannot bid on their own auction' });
    }

    const now = new Date();
    if (auction.status !== 'ACTIVE' || now < auction.startTime || now > auction.endTime) {
      return res.status(400).json({ success: false, message: 'Auction is not currently active' });
    }

    const expectedCurrentHighest = auction.currentHighestBid;
    const minRequired =
      expectedCurrentHighest > 0
        ? expectedCurrentHighest + auction.minBidIncrement
        : auction.startingPrice;

    if (bidAmount < minRequired) {
      return res.status(400).json({
        success: false,
        message: `Bid must be at least ₹${minRequired}/${auction.listing.unit}`,
      });
    }

    // Atomic optimistic concurrency update on Auction
    const previousBidderId = auction.highestBidder;
    const updatedAuction = await Auction.findOneAndUpdate(
      {
        _id: auction._id,
        status: 'ACTIVE',
        currentHighestBid: expectedCurrentHighest,
      },
      {
        $set: {
          currentHighestBid: bidAmount,
          highestBidder: req.user.id,
        },
        $inc: { totalBids: 1 },
        $push: {
          auditTrail: {
            action: 'BID_PLACED',
            actor: req.user.id,
            details: `Bid ₹${bidAmount}/${auction.listing.unit}`,
          },
        },
      },
      { new: true }
    );

    if (!updatedAuction) {
      return res.status(409).json({
        success: false,
        message: 'Another higher bid was just placed. Please refresh and bid again.',
      });
    }

    // Mark previous ACTIVE bids on this auction as OUTBID
    await Bid.updateMany(
      { auction: auction._id, status: 'ACTIVE' },
      { $set: { status: 'OUTBID' } }
    );

    const totalAmount = bidAmount * auction.listing.quantity;
    const bid = await Bid.create({
      auction: auction._id,
      listing: auction.listing._id,
      buyer: req.user.id,
      amountPerUnit: bidAmount,
      totalAmount,
      deliveryTerms: deliveryTerms || 'Ex-Farm Pickup',
      notes: notes || '',
      idempotencyKey: idempotencyKey || undefined,
      status: 'ACTIVE',
    });

    const populatedBid = await Bid.findById(bid._id).populate('buyer', 'name state district isVerified');

    // Broadcast real-time Socket.IO events
    const io = req.app.get('io');
    if (io) {
      io.to(`auction:${auction._id}`).emit('bid:placed', {
        auctionId: auction._id.toString(),
        currentHighestBid: bidAmount,
        totalBids: updatedAuction.totalBids,
        bid: populatedBid,
      });

      if (previousBidderId && previousBidderId.toString() !== req.user.id) {
        io.to(`user:${previousBidderId}`).emit('bid:outbid', {
          auctionId: auction._id.toString(),
          cropName: auction.listing.cropName,
          newHighestBid: bidAmount,
        });
      }

      io.to(`user:${auction.farmer}`).emit('bid:new-for-farmer', {
        auctionId: auction._id.toString(),
        cropName: auction.listing.cropName,
        amountPerUnit: bidAmount,
        buyerName: populatedBid.buyer?.name,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Bid placed successfully',
      data: {
        bid: populatedBid,
        auction: updatedAuction,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auctions/:id/accept-bid – Farmer explicitly accepts a bid.
 * Atomically completes the auction, locks the lot as SOLD, and creates a Transaction.
 */
export const acceptBid = async (req, res, next) => {
  try {
    const { bidId } = req.body;

    const auction = await Auction.findById(req.params.id).populate('listing');
    if (!auction) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }

    if (auction.farmer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the listing farmer can accept a bid' });
    }

    if (!['ACTIVE', 'ENDED'].includes(auction.status)) {
      return res.status(400).json({
        success: false,
        message: `Auction cannot be accepted in status ${auction.status}`,
      });
    }

    // Find target bid (either specified bidId or highest ACTIVE/OUTBID bid)
    const bid = bidId
      ? await Bid.findOne({ _id: bidId, auction: auction._id })
      : await Bid.findOne({ auction: auction._id, status: { $in: ['ACTIVE', 'OUTBID'] } })
          .sort({ amountPerUnit: -1 });

    if (!bid || ['REJECTED', 'WITHDRAWN'].includes(bid.status)) {
      return res.status(404).json({ success: false, message: 'Valid bid not found to accept' });
    }

    // Atomically lock auction as COMPLETED
    const lockedAuction = await Auction.findOneAndUpdate(
      { _id: auction._id, status: { $in: ['ACTIVE', 'ENDED'] } },
      {
        $set: {
          status: 'COMPLETED',
          winningBid: bid._id,
          currentHighestBid: bid.amountPerUnit,
          highestBidder: bid.buyer,
        },
        $push: {
          auditTrail: {
            action: 'BID_ACCEPTED',
            actor: req.user.id,
            details: `Accepted bid ${bid._id} at ₹${bid.amountPerUnit}/${auction.listing.unit}`,
          },
        },
      },
      { new: true }
    );

    if (!lockedAuction) {
      return res.status(409).json({ success: false, message: 'Auction was already completed' });
    }

    // Lock listing as SOLD
    await CropListing.findByIdAndUpdate(auction.listing._id, {
      $set: { status: 'SOLD', reservedBy: bid.buyer, reservedAt: new Date() },
    });

    // Update bid statuses
    await Bid.findByIdAndUpdate(bid._id, { $set: { status: 'ACCEPTED' } });
    await Bid.updateMany(
      { auction: auction._id, _id: { $ne: bid._id }, status: { $in: ['ACTIVE', 'OUTBID'] } },
      { $set: { status: 'REJECTED' } }
    );

    // Create Transaction
    const transaction = await Transaction.create({
      transactionCode: `TXN-${uuidv4().slice(0, 8).toUpperCase()}`,
      listing: auction.listing._id,
      auction: auction._id,
      bid: bid._id,
      farmer: auction.farmer,
      buyer: bid.buyer,
      cropName: auction.listing.cropName,
      quantity: auction.listing.quantity,
      unit: auction.listing.unit,
      agreedPricePerUnit: bid.amountPerUnit,
      totalAmount: bid.totalAmount,
      deliveryTerms: bid.deliveryTerms,
      status: 'PENDING_PAYMENT',
    });

    // Automatically generate Invoice and Transportation Shipment
    const { invoice, shipment } = await generateInvoiceAndShipmentForTransaction(
      transaction,
      auction.listing
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`auction:${auction._id}`).emit('auction:completed', {
        auctionId: auction._id.toString(),
        winningBidId: bid._id.toString(),
        agreedPricePerUnit: bid.amountPerUnit,
        transactionCode: transaction.transactionCode,
        invoiceNumber: invoice.invoiceNumber,
        shipmentCode: shipment.shipmentCode,
      });
    }

    res.json({
      success: true,
      message: 'Bid accepted! Transaction, Invoice, and Transportation Shipment generated.',
      data: {
        auction: lockedAuction,
        transaction,
        invoice,
        shipment,
      },
    });
  } catch (error) {
    next(error);
  }
};

/** POST /api/auctions/:id/reject-bid – Farmer rejects a specific bid */
export const rejectBid = async (req, res, next) => {
  try {
    const { bidId } = req.body;
    const auction = await Auction.findById(req.params.id);
    if (!auction) {
      return res.status(404).json({ success: false, message: 'Auction not found' });
    }
    if (auction.farmer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the listing farmer can reject a bid' });
    }

    const bid = await Bid.findOneAndUpdate(
      { _id: bidId, auction: auction._id, status: { $in: ['ACTIVE', 'OUTBID'] } },
      { $set: { status: 'REJECTED' } },
      { new: true }
    );

    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found or already finalized' });
    }

    auction.auditTrail.push({
      action: 'BID_REJECTED',
      actor: req.user.id,
      details: `Rejected bid ${bid._id} (₹${bid.amountPerUnit})`,
    });
    await auction.save();

    res.json({
      success: true,
      message: 'Bid rejected',
      data: { bid },
    });
  } catch (error) {
    next(error);
  }
};
