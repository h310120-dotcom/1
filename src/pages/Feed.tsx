import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { Heart, MessageCircle, Send, ArrowLeft } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import MagneticButton from '../components/MagneticButton';
import FeedCanvas from '../components/FeedCanvas';

interface Comment {
  id: string;
  text: string;
  createdAt: number;
}

interface Post {
  id: string;
  text: string;
  likes: number;
  comments: Comment[];
  createdAt: number;
  isLiked: boolean;
}

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostText, setNewPostText] = useState('');
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('neo-feed-posts');
    if (saved) {
      setPosts(JSON.parse(saved));
    } else {
      // Initial dummy data
      setPosts([
        {
          id: '1',
          text: 'Just deployed my new minimalist site! ✨',
          likes: 42,
          comments: [{ id: 'c1', text: 'Looks so clean!', createdAt: Date.now() }],
          createdAt: Date.now() - 10000,
          isLiked: false,
        },
      ]);
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('neo-feed-posts', JSON.stringify(posts));
  }, [posts]);

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim()) return;

    const newPost: Post = {
      id: Date.now().toString(),
      text: newPostText,
      likes: 0,
      comments: [],
      createdAt: Date.now(),
      isLiked: false,
    };

    setPosts([newPost, ...posts]);
    setNewPostText('');
  };

  const handleLike = (postId: string, e: React.MouseEvent) => {
    // Confetti explosion at click position
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    confetti({
      particleCount: 40,
      spread: 50,
      origin: { x, y },
      colors: ['#fecdd3', '#bae6fd', '#fef08a'], // Soft pastel colors
      shapes: ['circle'],
      scalar: 0.8,
    });

    setPosts(
      posts.map((p) => {
        if (p.id === postId) {
          return {
            ...p,
            likes: p.isLiked ? p.likes - 1 : p.likes + 1,
            isLiked: !p.isLiked,
          };
        }
        return p;
      })
    );
  };

  const handleCommentSubmit = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    const newComment: Comment = {
      id: Date.now().toString(),
      text: commentText,
      createdAt: Date.now(),
    };

    setPosts(
      posts.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p
      )
    );
    setCommentText('');
    setActiveCommentPostId(null);
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#E0DED8] p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <header className="flex items-center justify-between mb-8">
            <Link to="/" data-cursor-text="LEAVE">
              <MagneticButton className="bg-white p-3 brutal-border brutal-shadow-sm hover:bg-slate-50 text-slate-600">
                <ArrowLeft className="w-6 h-6" />
              </MagneticButton>
            </Link>
            <h1 className="text-2xl font-bold text-slate-800 bg-white px-6 py-3 brutal-border brutal-shadow-sm">
              Social Feed
            </h1>
            <div className="w-12" /> {/* Spacer */}
          </header>

          {/* Live Co-op Canvas */}
          <FeedCanvas />

          {/* Create Post Form */}
          <form onSubmit={handlePostSubmit} className="mb-12 bg-white p-6 brutal-border brutal-shadow relative">
            <div className="absolute -top-3 -right-3 bg-sky-100 text-sky-700 font-semibold px-3 py-1 rounded-full text-sm border border-sky-200">
              New
            </div>
            <textarea
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder="What's on your mind?"
              className="w-full h-32 p-4 text-lg border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-300 resize-none mb-4 text-slate-700 placeholder:text-slate-400"
              data-cursor-text="TYPE"
            />
            <div className="flex justify-end">
              <MagneticButton
                type="submit"
                data-cursor-text="POST"
                className="bg-sky-50 text-sky-600 p-4 brutal-border brutal-shadow-sm hover:bg-sky-100 flex items-center justify-center transition-colors"
              >
                <Send className="w-6 h-6 -ml-1 mt-1" />
              </MagneticButton>
            </div>
          </form>

          {/* Posts List */}
          <div className="space-y-8">
            <AnimatePresence>
              {posts.map((post) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 30, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.2 } }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="bg-white p-6 brutal-border brutal-shadow"
                >
                  <p className="text-xl font-medium mb-6 leading-relaxed text-slate-700">{post.text}</p>
                  
                  <div className="flex items-center gap-4 border-t border-slate-100 pt-4">
                    <button
                      onClick={(e) => handleLike(post.id, e)}
                      data-cursor-text="LIKE"
                      className={`flex items-center gap-2 font-semibold px-4 py-2 rounded-xl border transition-colors ${
                        post.isLiked 
                          ? 'bg-rose-50 border-rose-200 text-rose-600' 
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${post.isLiked ? 'fill-current' : ''}`} />
                      {post.likes}
                    </button>
                    
                    <button
                      onClick={() => setActiveCommentPostId(activeCommentPostId === post.id ? null : post.id)}
                      data-cursor-text="COMMENT"
                      className="flex items-center gap-2 font-semibold px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition-colors"
                    >
                      <MessageCircle className="w-5 h-5" />
                      {post.comments.length}
                    </button>
                  </div>

                  {/* Comments Section */}
                  <AnimatePresence>
                    {activeCommentPostId === post.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mt-6"
                      >
                        <div className="pl-6 border-l-2 border-slate-200 space-y-4">
                          {post.comments.map((comment) => (
                            <div key={comment.id} className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                              <p className="font-medium text-slate-600">{comment.text}</p>
                            </div>
                          ))}
                          
                          <form onSubmit={(e) => handleCommentSubmit(post.id, e)} className="flex gap-2 mt-4">
                            <input
                              type="text"
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              placeholder="Add a reply..."
                              className="flex-1 p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-100 focus:border-sky-300 text-slate-700 placeholder:text-slate-400"
                              data-cursor-text="TYPE"
                            />
                            <button
                              type="submit"
                              data-cursor-text="REPLY"
                              className="bg-slate-800 text-white px-6 font-semibold rounded-xl hover:bg-slate-700 transition-colors"
                            >
                              Reply
                            </button>
                          </form>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
