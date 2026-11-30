/**
 * Message model – stores original & translated message text, languages, and delivery status.
 * Note: Large audio files are never stored as base64 in MongoDB.
 */
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalText: {
      type: String,
      required: true,
      trim: true,
    },
    originalLanguage: {
      type: String,
      default: 'en',
    },
    translatedText: {
      type: String,
      default: '',
    },
    targetLanguage: {
      type: String,
      default: 'en',
    },
    translationMode: {
      type: String,
      default: 'same-language-passthrough',
    },
    wasVoiceInput: {
      type: Boolean,
      default: false,
    },
    audioConsentGiven: {
      type: Boolean,
      default: false,
    },
    translationReported: {
      type: Boolean,
      default: false,
    },
    deliveryStatus: {
      type: String,
      enum: ['SENT', 'DELIVERED', 'READ'],
      default: 'SENT',
    },
  },
  { timestamps: true }
);

const Message = mongoose.model('Message', messageSchema);

export default Message;
