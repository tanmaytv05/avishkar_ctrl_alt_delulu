/**
 * Message routes – real-time multilingual farmer-buyer chat.
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import Conversation from './conversation.model.js';
import Message from './message.model.js';
import User from '../users/user.model.js';
import { translateTextService } from '../languages/bhashini.service.js';

const router = Router();

/** GET /api/messages/users – List other users available to chat with */
router.get('/users', authenticate, async (req, res, next) => {
  try {
    const users = await User.find({ _id: { $ne: req.user.id }, isActive: true })
      .select('name role state district preferredLanguage isVerified')
      .limit(30);
    res.json({ success: true, data: { users } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/messages/conversations – Get logged-in user's conversations */
router.get('/conversations', authenticate, async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ participants: req.user.id })
      .populate('participants', 'name role state district preferredLanguage')
      .sort({ lastMessageAt: -1 });

    res.json({ success: true, data: { conversations } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/messages/conversations – Start or retrieve 1-on-1 conversation */
router.post('/conversations', authenticate, async (req, res, next) => {
  try {
    const { recipientId, listingId } = req.body;
    if (!recipientId) {
      return res.status(400).json({ success: false, message: 'recipientId is required' });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [req.user.id, recipientId], $size: 2 },
    }).populate('participants', 'name role state district preferredLanguage');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user.id, recipientId],
        listing: listingId || null,
      });
      conversation = await Conversation.findById(conversation._id).populate(
        'participants',
        'name role state district preferredLanguage'
      );
    }

    res.status(201).json({ success: true, data: { conversation } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/messages/:conversationId – Get messages (participants only) */
router.get('/:conversationId', authenticate, async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation || !conversation.participants.some((p) => p.toString() === req.user.id)) {
      return res.status(403).json({ success: false, message: 'Access denied to conversation' });
    }

    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'name role preferredLanguage')
      .sort({ createdAt: 1 });

    res.json({ success: true, data: { messages } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/messages/:conversationId – Send & auto-translate message */
router.post('/:conversationId', authenticate, async (req, res, next) => {
  try {
    const { text, sourceLang, targetLang, wasVoiceInput, audioConsentGiven } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Message text is required' });
    }

    const conversation = await Conversation.findById(req.params.conversationId).populate(
      'participants',
      'preferredLanguage'
    );
    if (!conversation || !conversation.participants.some((p) => p._id.toString() === req.user.id)) {
      return res.status(403).json({ success: false, message: 'Access denied to conversation' });
    }

    const senderObj = conversation.participants.find((p) => p._id.toString() === req.user.id);
    const otherObj = conversation.participants.find((p) => p._id.toString() !== req.user.id);

    const resolvedSource = sourceLang || senderObj?.preferredLanguage || 'en';
    const resolvedTarget = targetLang || otherObj?.preferredLanguage || 'en';

    const translation = await translateTextService({
      text: text.trim(),
      sourceLang: resolvedSource,
      targetLang: resolvedTarget,
    });

    const msg = await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      originalText: text.trim(),
      originalLanguage: resolvedSource,
      translatedText: translation.translatedText,
      targetLanguage: resolvedTarget,
      translationMode: translation.translationMode,
      wasVoiceInput: Boolean(wasVoiceInput),
      audioConsentGiven: Boolean(audioConsentGiven),
      deliveryStatus: 'DELIVERED',
    });

    conversation.lastMessagePreview = translation.translatedText || text.trim();
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMsg = await Message.findById(msg._id).populate('sender', 'name role preferredLanguage');

    const io = req.app.get('io');
    if (io) {
      io.to(`chat:${conversation._id}`).emit('chat:message', populatedMsg);
    }

    res.status(201).json({ success: true, data: { message: populatedMsg } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/messages/:messageId/report-translation – Flag translation error */
router.post('/:messageId/report-translation', authenticate, async (req, res, next) => {
  try {
    const msg = await Message.findByIdAndUpdate(
      req.params.messageId,
      { $set: { translationReported: true } },
      { new: true }
    );
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    res.json({ success: true, message: 'Translation issue reported for review', data: { message: msg } });
  } catch (error) {
    next(error);
  }
});

export default router;
