import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import { ArrowLeft, Github, Twitter, Linkedin, Mail, Globe, Heart, MessageCircle, Send, Image as ImageIcon, X, Music, Play, Pause } from 'lucide-react';
import PageTransition from '../components/PageTransition';
import TiltCard from '../components/TiltCard';
import MagneticButton from '../components/MagneticButton';

interface Comment {
  id: string;
  text: string;
  createdAt: number;
}

interface ProfilePost {
  id: string;
  text: string;
  image?: string;
  audio?: string;
  audioStart?: number;
  audioEnd?: number;
  likes: number;
  comments: Comment[];
  createdAt: number;
  isLiked: boolean;
}

const PostAudioPlayer = ({ 
  src, 
  start, 
  end, 
  isCurrentlyPlaying, 
  onToggle 
}: { 
  src: string, 
  start: number, 
  end: number, 
  isCurrentlyPlaying: boolean, 
  onToggle: () => void 
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isCurrentlyPlaying) {
      if (audio.currentTime < start || audio.currentTime >= end) {
        audio.currentTime = start;
      }
      audio.play().catch(e => {
        console.error("Autoplay blocked:", e);
        onToggle();
      });
    } else {
      audio.pause();
    }
  }, [isCurrentlyPlaying, start, end]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      if (audio.currentTime >= end) {
        audio.currentTime = start;
        if (isCurrentlyPlaying) {
          audio.play().catch(() => {});
        }
      }
      setProgress(((audio.currentTime - start) / (end - start)) * 100);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    return () => audio.removeEventListener('timeupdate', handleTimeUpdate);
  }, [start, end, isCurrentlyPlaying]);

  return (
    <div className={`rounded-xl p-3 flex items-center gap-3 mb-6 transition-colors ${isCurrentlyPlaying ? 'bg-rose-50 border border-rose-200' : 'bg-slate-100'}`}>
      <audio ref={audioRef} src={src} preload="metadata" />
      <button onClick={onToggle} className={`w-10 h-10 text-white rounded-full flex items-center justify-center transition-colors shrink-0 ${isCurrentlyPlaying ? 'bg-rose-600 hover:bg-rose-700 shadow-md' : 'bg-rose-500 hover:bg-rose-600'}`}>
        {isCurrentlyPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-1" />}
      </button>
      <div className="flex-1 flex flex-col justify-center gap-1.5">
        {isCurrentlyPlaying && <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider leading-none">Playing Background Music</span>}
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-rose-500 transition-all duration-75" style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} />
        </div>
      </div>
      <div className="text-xs font-medium text-slate-500 shrink-0 w-12 text-right">
        {(end - start).toFixed(1)}s
      </div>
    </div>
  );
};

export default function Profile() {
  const links = [
    { name: 'GitHub', icon: Github, color: 'text-slate-700 bg-slate-50', url: '#' },
    { name: 'Twitter', icon: Twitter, color: 'text-sky-500 bg-sky-50', url: '#' },
    { name: 'LinkedIn', icon: Linkedin, color: 'text-blue-600 bg-blue-50', url: '#' },
    { name: 'Email', icon: Mail, color: 'text-rose-500 bg-rose-50', url: '#' },
    { name: 'Website', icon: Globe, color: 'text-teal-500 bg-teal-50', url: '#' },
  ];

  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [newPostText, setNewPostText] = useState('');
  const [newPostImage, setNewPostImage] = useState<string | null>(null);
  const [newPostAudio, setNewPostAudio] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioStartTime, setAudioStartTime] = useState(0);
  const [audioEndTime, setAudioEndTime] = useState(0);
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('neo-profile-posts');
    if (saved) {
      setPosts(JSON.parse(saved));
    } else {
      // Initial dummy data
      setPosts([
        {
          id: '1',
          text: 'Just finished setting up my new profile page! What do you guys think? 🚀',
          likes: 12,
          comments: [{ id: 'c1', text: 'Looks awesome!', createdAt: Date.now() }],
          createdAt: Date.now() - 100000,
          isLiked: false,
        },
      ]);
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('neo-profile-posts', JSON.stringify(posts));
  }, [posts]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Image is too large! Please choose an image under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setNewPostImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('Audio is too large! Please choose a file under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setNewPostAudio(dataUrl);
      
      const tempAudio = new Audio(dataUrl);
      tempAudio.onloadedmetadata = () => {
        setAudioDuration(tempAudio.duration);
        setAudioStartTime(0);
        setAudioEndTime(Math.min(tempAudio.duration, 15)); // Default 15s clip
      };
    };
    reader.readAsDataURL(file);
    
    if (audioInputRef.current) {
      audioInputRef.current.value = '';
    }
  };

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim() && !newPostImage && !newPostAudio) return;

    const newPost: ProfilePost = {
      id: Date.now().toString(),
      text: newPostText,
      image: newPostImage || undefined,
      audio: newPostAudio || undefined,
      audioStart: newPostAudio ? audioStartTime : undefined,
      audioEnd: newPostAudio ? audioEndTime : undefined,
      likes: 0,
      comments: [],
      createdAt: Date.now(),
      isLiked: false,
    };

    setPosts([newPost, ...posts]);
    setNewPostText('');
    setNewPostImage(null);
    if (newPostAudio) {
      setPlayingAudioId(newPost.id);
    }
    setNewPostAudio(null);
  };

  const handleLike = (postId: string, e: React.MouseEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    confetti({
      particleCount: 40,
      spread: 50,
      origin: { x, y },
      colors: ['#fecdd3', '#bae6fd', '#fef08a'],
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
      <div className="min-h-screen bg-[#E0DED8] p-4 md:p-8 flex flex-col items-center">
        <header className="w-full max-w-5xl flex items-center justify-between mb-12">
          <Link to="/" data-cursor-text="LEAVE">
            <MagneticButton className="bg-white p-3 brutal-border brutal-shadow-sm hover:bg-slate-50 text-slate-600">
              <ArrowLeft className="w-6 h-6" />
            </MagneticButton>
          </Link>
          <h1 className="text-2xl font-bold bg-rose-50 text-rose-700 px-6 py-3 brutal-border brutal-shadow-sm">
            My Profile
          </h1>
          <div className="w-12" />
        </header>

        {/* Bento Grid Layout */}
        <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          
          {/* Main Profile Card */}
          <div className="md:col-span-2 md:row-span-2">
            <TiltCard className="h-full">
              <div className="bg-white h-full p-8 brutal-border brutal-shadow flex flex-col justify-center relative overflow-hidden group">
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-amber-50 rounded-full opacity-50 group-hover:scale-150 transition-transform duration-700 ease-out" />
                <div className="relative z-10">
                  <div className="w-32 h-32 bg-sky-50 border border-slate-200 rounded-full mb-6 overflow-hidden p-1">
                    <img 
                      src="https://picsum.photos/seed/avatar/200/200" 
                      alt="Avatar" 
                      className="w-full h-full object-cover rounded-full"
                    />
                  </div>
                  <h2 className="text-4xl font-bold mb-4 text-slate-800">陳德圖</h2>
                  <p className="text-lg font-medium max-w-md text-slate-600">
                    Hahaha fk
                  </p>
                </div>
              </div>
            </TiltCard>
          </div>

          {/* Stats/Info Card 1 */}
          <div className="md:col-span-1">
            <TiltCard className="h-full">
              <div className="bg-sky-50 text-sky-800 h-full p-6 brutal-border brutal-shadow flex flex-col justify-center items-center text-center">
                <h3 className="text-5xl font-bold mb-2">42+</h3>
                <p className="text-lg font-medium">Trouble Record</p>
              </div>
            </TiltCard>
          </div>

          {/* Stats/Info Card 2 */}
          <div className="md:col-span-1">
            <TiltCard className="h-full">
              <div className="bg-amber-50 text-amber-800 h-full p-6 brutal-border brutal-shadow flex flex-col justify-center items-center text-center">
                <h3 className="text-5xl font-bold mb-2">∞</h3>
                <p className="text-lg font-medium">Online Hours</p>
              </div>
            </TiltCard>
          </div>

          {/* Social Links Portal */}
          <div className="md:col-span-3 bg-white p-8 brutal-border brutal-shadow mt-4">
            <h3 className="text-2xl font-bold mb-8 text-center text-slate-800">The Portal</h3>
            <div className="flex flex-wrap justify-center gap-6">
              {links.map((link, index) => (
                <motion.a
                  key={link.name}
                  href={link.url}
                  data-cursor-text="GO"
                  className={`flex items-center justify-center w-20 h-20 rounded-full border border-slate-200 shadow-sm ${link.color} hover:scale-110 transition-transform`}
                  drag
                  dragConstraints={{ left: -20, right: 20, top: -20, bottom: 20 }}
                  whileHover={{ scale: 1.1, rotate: Math.random() * 10 - 5 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, type: 'spring' }}
                >
                  <link.icon className="w-8 h-8" />
                </motion.a>
              ))}
            </div>
            <p className="text-center mt-6 font-medium text-slate-400 text-sm">
              (Drag the bubbles around!)
            </p>
          </div>
        </div>

        {/* Life Feed Section */}
        <div className="w-full max-w-2xl">
          <h3 className="text-3xl font-bold mb-8 text-slate-800 text-center">Life Updates</h3>
          
          {/* Create Post Form */}
          <form onSubmit={handlePostSubmit} className="mb-12 bg-white p-6 brutal-border brutal-shadow relative">
            <div className="absolute -top-3 -right-3 bg-rose-100 text-rose-700 font-semibold px-3 py-1 rounded-full text-sm border border-rose-200">
              Share
            </div>
            <textarea
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder="What's happening in your life?"
              className="w-full h-32 p-4 text-lg border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-300 resize-none mb-4 text-slate-700 placeholder:text-slate-400"
              data-cursor-text="TYPE"
            />
            
            {newPostImage && (
              <div className="relative mb-4 inline-block">
                <img src={newPostImage} alt="Upload preview" className="max-h-64 rounded-xl border border-slate-200 object-contain" />
                <button
                  type="button"
                  onClick={() => setNewPostImage(null)}
                  className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 hover:bg-rose-600 transition-colors shadow-sm"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {newPostAudio && (
              <div className="mb-4 p-4 border border-slate-200 rounded-xl bg-slate-50 relative">
                <button
                  type="button"
                  onClick={() => setNewPostAudio(null)}
                  className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 hover:bg-rose-600 transition-colors shadow-sm z-10"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 mb-4 text-slate-700 font-medium">
                  <Music className="w-5 h-5 text-rose-500" />
                  <span>Audio Track ({audioDuration.toFixed(1)}s)</span>
                </div>
                <audio src={newPostAudio} controls className="w-full mb-4 h-10" />
                
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm text-slate-600 mb-1">
                      <span>Start Time</span>
                      <span className="font-medium">{audioStartTime.toFixed(1)}s</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max={audioDuration} 
                      step="0.1" 
                      value={audioStartTime} 
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setAudioStartTime(val);
                        if (val >= audioEndTime) setAudioEndTime(Math.min(audioDuration, val + 1));
                      }} 
                      className="w-full accent-rose-500" 
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm text-slate-600 mb-1">
                      <span>End Time</span>
                      <span className="font-medium">{audioEndTime.toFixed(1)}s</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max={audioDuration} 
                      step="0.1" 
                      value={audioEndTime} 
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setAudioEndTime(val);
                        if (val <= audioStartTime) setAudioStartTime(Math.max(0, val - 1));
                      }} 
                      className="w-full accent-rose-500" 
                    />
                  </div>
                  <div className="text-center text-sm font-medium text-rose-600 bg-rose-50 py-1 rounded-md">
                    Selected Clip: {(audioEndTime - audioStartTime).toFixed(1)}s
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center">
              <div className="flex gap-2">
                <div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    data-cursor-text="PHOTO"
                    className="flex items-center gap-2 text-slate-500 hover:text-rose-500 transition-colors font-medium px-3 py-2 rounded-lg hover:bg-rose-50"
                  >
                    <ImageIcon className="w-5 h-5" />
                    <span className="hidden sm:inline">Photo</span>
                  </button>
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                    className="hidden" 
                  />
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    data-cursor-text="MUSIC"
                    className="flex items-center gap-2 text-slate-500 hover:text-rose-500 transition-colors font-medium px-3 py-2 rounded-lg hover:bg-rose-50"
                  >
                    <Music className="w-5 h-5" />
                    <span className="hidden sm:inline">Music</span>
                  </button>
                  <input 
                    type="file" 
                    accept="audio/*" 
                    ref={audioInputRef} 
                    onChange={handleAudioUpload} 
                    className="hidden" 
                  />
                </div>
              </div>
              <MagneticButton
                type="submit"
                data-cursor-text="POST"
                className="bg-rose-50 text-rose-600 p-4 brutal-border brutal-shadow-sm hover:bg-rose-100 flex items-center justify-center transition-colors"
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
                  {post.text && <p className="text-xl font-medium mb-4 leading-relaxed text-slate-700 whitespace-pre-wrap">{post.text}</p>}
                  
                  {post.image && (
                    <div className="mb-6 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                      <img src={post.image} alt="Post content" className="w-full max-h-[500px] object-contain" />
                    </div>
                  )}

                  {post.audio && post.audioStart !== undefined && post.audioEnd !== undefined && (
                    <PostAudioPlayer 
                      src={post.audio} 
                      start={post.audioStart} 
                      end={post.audioEnd} 
                      isCurrentlyPlaying={playingAudioId === post.id}
                      onToggle={() => setPlayingAudioId(playingAudioId === post.id ? null : post.id)}
                    />
                  )}
                  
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
                              className="flex-1 p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-300 text-slate-700 placeholder:text-slate-400"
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
