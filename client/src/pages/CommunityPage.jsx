/**
 * Cross-State Farmer Community page – crop/state groups, posts, likes, comments & translation.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiUsers, FiHeart, FiGlobe, FiSend, FiMessageCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function CommunityPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState('');
  const [translations, setTranslations] = useState({});
  const [commentText, setCommentText] = useState({});
  const [loading, setLoading] = useState(true);

  const loadCommunity = async (groupId = selectedGroup) => {
    setLoading(true);
    try {
      const [grpRes, postRes] = await Promise.all([
        api.get('/community/groups'),
        api.get('/community/posts', { params: groupId ? { communityId: groupId } : {} }),
      ]);
      setGroups(grpRes.data.data.groups);
      setPosts(postRes.data.data.posts);
      if (!groupId && grpRes.data.data.groups.length > 0) {
        setSelectedGroup(grpRes.data.data.groups[0]._id);
      }
    } catch {
      toast.error('Failed to load farmer community');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCommunity('');
  }, []);

  const handleSelectGroup = (id) => {
    setSelectedGroup(id);
    loadCommunity(id);
  };

  const handleJoin = async (id) => {
    try {
      const res = await api.post(`/community/groups/${id}/join`);
      toast.success(res.data.message);
      await loadCommunity(selectedGroup);
    } catch {
      toast.error('Could not join group');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPost.trim() || !selectedGroup) return;
    try {
      await api.post('/community/posts', {
        communityId: selectedGroup,
        content: newPost,
        originalLanguage: user?.preferredLanguage || 'en',
      });
      setNewPost('');
      toast.success('Post shared!');
      await loadCommunity(selectedGroup);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post');
    }
  };

  const handleLike = async (postId) => {
    try {
      await api.post(`/community/posts/${postId}/like`);
      await loadCommunity(selectedGroup);
    } catch {
      toast.error('Could not like post');
    }
  };

  const handleComment = async (postId) => {
    const text = commentText[postId]?.trim();
    if (!text) return;
    try {
      await api.post(`/community/posts/${postId}/comments`, {
        text,
        originalLanguage: user?.preferredLanguage || 'en',
      });
      setCommentText((prev) => ({ ...prev, [postId]: '' }));
      await loadCommunity(selectedGroup);
    } catch {
      toast.error('Failed to add comment');
    }
  };

  const handleTranslatePost = async (postId) => {
    try {
      const targetLang = user?.preferredLanguage || 'kn';
      const res = await api.post(`/community/posts/${postId}/translate`, { targetLang });
      setTranslations((prev) => ({ ...prev, [postId]: res.data.data }));
    } catch {
      toast.error('Translation failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('community.title')}</h1>
        <p className="text-sm text-gray-500">
          {t('community.subtitle')}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Groups Sidebar */}
        <div className="card space-y-3 h-fit">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <FiUsers className="text-primary-600" /> Farmer Groups
          </h2>
          <div className="space-y-2">
            {groups.map((g) => (
              <div
                key={g._id}
                className={`rounded-lg border p-3 text-sm cursor-pointer ${
                  selectedGroup === g._id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() => handleSelectGroup(g._id)}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900">{g.name}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleJoin(g._id);
                    }}
                    className="rounded bg-white border border-primary-300 px-2 py-0.5 text-[11px] font-semibold text-primary-700 hover:bg-primary-100"
                  >
                    Join ({g.members?.length || 0})
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">{g.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Feed */}
        <div className="lg:col-span-2 space-y-4">
          <form onSubmit={handleCreatePost} className="card space-y-3">
            <textarea
              rows={3}
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="Share crop tips, harvest updates, or ask fellow farmers…"
              className="input-field"
            />
            <div className="flex justify-end">
              <button type="submit" className="btn-primary inline-flex items-center gap-2 text-sm">
                <FiSend /> Post to Group
              </button>
            </div>
          </form>

          {loading ? (
            <p className="text-center text-gray-500 py-8">Loading posts…</p>
          ) : posts.length === 0 ? (
            <div className="card py-8 text-center text-sm text-gray-400">No posts in this group yet.</div>
          ) : (
            posts.map((p) => (
              <div key={p._id} className="card space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>
                    <strong className="text-gray-900 text-sm">{p.author?.name}</strong> · {p.author?.state || 'India'} ·{' '}
                    Lang: {p.originalLanguage?.toUpperCase()}
                  </span>
                  <span>{new Date(p.createdAt).toLocaleString('en-IN')}</span>
                </div>

                <p className="text-gray-800">{p.content}</p>

                {translations[p._id] && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs text-blue-900">
                    <strong>Translated ({translations[p._id].targetLanguage?.toUpperCase()}):</strong>{' '}
                    {translations[p._id].translatedText}
                  </div>
                )}

                <div className="flex items-center gap-4 border-t border-gray-100 pt-2 text-xs text-gray-600">
                  <button onClick={() => handleLike(p._id)} className="inline-flex items-center gap-1 hover:text-red-600">
                    <FiHeart /> {p.likes?.length || 0} Likes
                  </button>
                  <span className="inline-flex items-center gap-1">
                    <FiMessageCircle /> {p.comments?.length || 0} Comments
                  </span>
                  <button
                    onClick={() => handleTranslatePost(p._id)}
                    className="inline-flex items-center gap-1 text-primary-600 font-medium hover:underline"
                  >
                    <FiGlobe /> Translate to {user?.preferredLanguage?.toUpperCase() || 'My Language'}
                  </button>
                </div>

                {/* Comments */}
                {p.comments?.length > 0 && (
                  <div className="space-y-1.5 rounded-lg bg-gray-50 p-2.5 text-xs">
                    {p.comments.map((c, idx) => (
                      <p key={idx}>
                        <strong>{c.author?.name}:</strong> {c.text}
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={commentText[p._id] || ''}
                    onChange={(e) => setCommentText((prev) => ({ ...prev, [p._id]: e.target.value }))}
                    placeholder="Write a comment…"
                    className="input-field py-1.5 text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleComment(p._id)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
