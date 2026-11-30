/**
 * Automated Invoice & Transportation Generation Service.
 * Deterministically creates both a Shipment (PICKUP_SCHEDULED) and an itemized Invoice (INV-...)
 * whenever a Transaction is finalized.
 */
import { v4 as uuidv4 } from 'uuid';
import Invoice from './invoice.model.js';
import { Shipment } from '../logistics/logistics.model.js';
import User from '../users/user.model.js';
import { estimateSellingCostsPerUnit } from '../ai/netReturn.service.js';

export const generateInvoiceAndShipmentForTransaction = async (transaction, listing = null) => {
  // Check if already generated (idempotent)
  const existingInvoice = await Invoice.findOne({ transaction: transaction._id }).populate('shipment');
  if (existingInvoice) {
    return { invoice: existingInvoice, shipment: existingInvoice.shipment };
  }

  const [farmerUser, buyerUser] = await Promise.all([
    User.findById(transaction.farmer).select('name state district village'),
    User.findById(transaction.buyer).select('name state district'),
  ]);

  const pickupLocation =
    [listing?.location?.village, listing?.location?.district || farmerUser?.district, listing?.location?.state || farmerUser?.state]
      .filter(Boolean)
      .join(', ') || 'Registered Farm Location';

  const destinationLocation =
    [buyerUser?.district, buyerUser?.state].filter(Boolean).join(', ') || 'Buyer Destination';

  // Deterministic transport estimate
  const costInfo = estimateSellingCostsPerUnit({
    farmerState: farmerUser?.state || listing?.location?.state,
    buyerState: buyerUser?.state,
    deliveryTerms: transaction.deliveryTerms,
  });

  const estimatedTransportCost = costInfo.transportCostPerUnit * transaction.quantity;

  // 1. Auto-create Shipment
  let shipment = await Shipment.findOne({ transaction: transaction._id });
  if (!shipment) {
    shipment = await Shipment.create({
      shipmentCode: `SHP-${uuidv4().slice(0, 8).toUpperCase()}`,
      transaction: transaction._id,
      farmer: transaction.farmer,
      buyer: transaction.buyer,
      cropName: transaction.cropName,
      quantity: transaction.quantity,
      unit: transaction.unit,
      pickupLocation,
      destinationLocation,
      estimatedCost: estimatedTransportCost,
      estimatedDeliveryDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      status: 'PICKUP_SCHEDULED',
      timeline: [
        {
          status: 'PICKUP_SCHEDULED',
          note: `Transportation automatically generated upon bid acceptance (${transaction.transactionCode})`,
        },
      ],
    });
  }

  // 2. Auto-create Invoice
  const invoice = await Invoice.create({
    invoiceNumber: `INV-${uuidv4().slice(0, 8).toUpperCase()}`,
    transaction: transaction._id,
    shipment: shipment._id,
    farmer: transaction.farmer,
    buyer: transaction.buyer,
    cropName: transaction.cropName,
    quantity: transaction.quantity,
    unit: transaction.unit,
    agreedPricePerUnit: transaction.agreedPricePerUnit,
    subtotalAmount: transaction.totalAmount,
    estimatedTransportCost,
    farmerPlatformFee: 0,
    totalPayableAmount: transaction.totalAmount,
    deliveryTerms: transaction.deliveryTerms,
    pickupLocation,
    destinationLocation,
    status: transaction.status === 'PAID' ? 'PAID' : 'ISSUED',
    paidAt: transaction.status === 'PAID' ? new Date() : null,
  });

  return { invoice, shipment };
};
