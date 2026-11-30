/**
 * Cross-State Farmer Community routes – groups, posts, likes, comments, and auto-translation.
 */
import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { Community, CommunityPost } from './community.model.js';
import { translateTextService } from '../languages/bhashini.service.js';

const router = Router();

const DEFAULT_COMMUNITIES = [
  { name: 'Maize Farmers India', cropFocus: 'Maize', stateFocus: 'All India', description: 'Share maize cultivation, moisture tips, and mandi trends.' },
  { name: 'Karnataka Farmers', cropFocus: 'All Crops', stateFocus: 'Karnataka', description: 'Connect with farmers across Shivamogga, Davangere, Raichur, and Kolar.' },
  { name: 'Rajasthan Farmers', cropFocus: 'All Crops', stateFocus: 'Rajasthan', description: 'Connect with farmers and traders in Jaipur, Kota, and Jodhpur.' },
  { name: 'Tomato Farmers India', cropFocus: 'Tomato', stateFocus: 'All India', description: 'Discuss tomato grades, storage, and direct buyer demand.' },
  { name: 'Inter-State Agricultural Trading', cropFocus: 'All Crops', stateFocus: 'All India', description: 'Cross-state logistics, pricing, and FPO collaboration.' },
];

const ensureDefaultCommunities = async () => {
  const count = await Community.countDocuments();
  if (count === 0) {
    await Community.insertMany(DEFAULT_COMMUNITIES);
  }
};

/** GET /api/community/groups */
router.get('/groups', authenticate, async (req, res, next) => {
  try {
    await ensureDefaultCommunities();
    const groups = await Community.find().sort({ name: 1 });
    res.json({ success: true, data: { groups } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/community/groups/:id/join */
router.post('/groups/:id/join', authenticate, async (req, res, next) => {
  try {
    const group = await Community.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { members: req.user.id } },
      { new: true }
    );
    if (!group) return res.status(404).json({ success: false, message: 'Community not found' });
    res.json({ success: true, message: `Joined ${group.name}`, data: { group } });
  } catch (error) {
    next(error);
  }
});

/** GET /api/community/posts */
router.get('/posts', authenticate, async (req, res, next) => {
  try {
    await ensureDefaultCommunities();
    const { communityId } = req.query;
    const filter = communityId ? { community: communityId } : {};

    const posts = await CommunityPost.find(filter)
      .populate('community', 'name cropFocus stateFocus')
      .populate('author', 'name role state district preferredLanguage')
      .populate('comments.author', 'name state preferredLanguage')
      .sort({ createdAt: -1 })
      .limit(40);

    res.json({ success: true, data: { posts } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/community/posts */
router.post('/posts', authenticate, async (req, res, next) => {
  try {
    const { communityId, content, originalLanguage } = req.body;
    if (!communityId || !content?.trim()) {
      return res.status(400).json({ success: false, message: 'communityId and content are required' });
    }

    const post = await CommunityPost.create({
      community: communityId,
      author: req.user.id,
      content: content.trim(),
      originalLanguage: originalLanguage || 'en',
    });

    const populated = await CommunityPost.findById(post._id)
      .populate('community', 'name cropFocus stateFocus')
      .populate('author', 'name role state district preferredLanguage');

    res.status(201).json({ success: true, data: { post: populated } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/community/posts/:id/like */
router.post('/posts/:id/like', authenticate, async (req, res, next) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const alreadyLiked = post.likes.some((id) => id.toString() === req.user.id);
    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== req.user.id);
    } else {
      post.likes.push(req.user.id);
    }
    await post.save();

    res.json({ success: true, data: { likesCount: post.likes.length, liked: !alreadyLiked } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/community/posts/:id/comments */
router.post('/posts/:id/comments', authenticate, async (req, res, next) => {
  try {
    const { text, originalLanguage } = req.body;
    if (!text?.trim()) return res.status(400).json({ success: false, message: 'Comment text is required' });

    const post = await CommunityPost.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          comments: {
            author: req.user.id,
            text: text.trim(),
            originalLanguage: originalLanguage || 'en',
          },
        },
      },
      { new: true }
    )
      .populate('author', 'name state preferredLanguage')
      .populate('comments.author', 'name state preferredLanguage');

    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    res.status(201).json({ success: true, data: { post } });
  } catch (error) {
    next(error);
  }
});

/** POST /api/community/posts/:id/translate – Translate community post to target language */
router.post('/posts/:id/translate', authenticate, async (req, res, next) => {
  try {
    const { targetLang = 'kn' } = req.body;
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const translated = await translateTextService({
      text: post.content,
      sourceLang: post.originalLanguage || 'en',
      targetLang,
    });

    res.json({
      success: true,
      data: {
        postId: post._id,
        originalText: post.content,
        originalLanguage: post.originalLanguage,
        translatedText: translated.translatedText,
        targetLanguage: targetLang,
        translationMode: translated.translationMode,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
