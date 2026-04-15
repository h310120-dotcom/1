import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Music, X, Minus, Play, Pause, SkipBack, SkipForward, Upload, ListMusic, Trash2 } from 'lucide-react';

// IndexedDB Helpers (用來將音樂永久儲存在瀏覽器中)
const DB_NAME = 'VibesAudioDB';
const STORE_NAME = 'tracks';

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const saveTrackToDB = async (file: File) => {
  const db = await initDB();
  return new Promise<any>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const track = { title: file.name.replace(/\.[^/.]+$/, ""), file: file };
    const request = store.add(track);
    request.onsuccess = () => resolve({
      id: request.result,
      title: track.title,
      artist: "Local Upload",
      url: URL.createObjectURL(file)
    });
    request.onerror = () => reject(request.error);
  });
};

const loadTracksFromDB = async () => {
  const db = await initDB();
  return new Promise<any[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => {
      const tracks = request.result.map(t => ({
        id: t.id,
        title: t.title,
        artist: "Local Upload",
        url: URL.createObjectURL(t.file)
      }));
      resolve(tracks);
    };
    request.onerror = () => reject(request.error);
  });
};

const deleteTrackFromDB = async (id: number) => {
  const db = await initDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

export default function MusicPlayer() {
  const [playlist, setPlaylist] = useState<any[]>([]);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [progress, setProgress] = useState(0);
  const [showPlaylist, setShowPlaylist] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved tracks on mount
  useEffect(() => {
    loadTracksFromDB().then(savedTracks => {
      if (savedTracks.length > 0) {
        setPlaylist(savedTracks);
      }
    }).catch(err => console.error("Failed to load tracks from DB:", err));
  }, []);

  // Handle play/pause
  useEffect(() => {
    if (audioRef.current && playlist.length > 0) {
      if (isPlaying) {
        audioRef.current.play().catch((err) => {
          console.error("Audio playback failed:", err);
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack, playlist]);

  if (!isVisible) return null;

  const togglePlay = () => {
    if (playlist.length === 0) return;
    setIsPlaying(!isPlaying);
  };

  const nextTrack = () => {
    if (playlist.length === 0) return;
    setCurrentTrack((prev) => (prev + 1) % playlist.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    if (playlist.length === 0) return;
    setCurrentTrack((prev) => (prev - 1 + playlist.length) % playlist.length);
    setIsPlaying(true);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration;
      if (duration) {
        setProgress((current / duration) * 100);
      }
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (audioRef.current && audioRef.current.duration) {
      const bounds = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - bounds.left;
      const percentage = x / bounds.width;
      audioRef.current.currentTime = percentage * audioRef.current.duration;
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newTracks = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const track = await saveTrackToDB(files[i]);
        newTracks.push(track);
      } catch (err) {
        console.error("Failed to save track:", err);
      }
    }

    setPlaylist(prev => {
      const updated = [...prev, ...newTracks];
      setCurrentTrack(prev.length); // Play the first newly uploaded track
      return updated;
    });
    
    setIsPlaying(true);
    setShowPlaylist(true);
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeleteTrack = async (e: React.MouseEvent, trackId: number | string, index: number) => {
    e.stopPropagation();
    
    // If it's a saved track (has numeric ID from IndexedDB)
    if (typeof trackId === 'number') {
      try {
        await deleteTrackFromDB(trackId);
      } catch (err) {
        console.error("Failed to delete track:", err);
      }
    }

    const newPlaylist = playlist.filter((_, i) => i !== index);
    setPlaylist(newPlaylist);
    
    if (newPlaylist.length === 0) {
      setIsPlaying(false);
      setCurrentTrack(0);
    } else if (currentTrack === index) {
      setIsPlaying(false);
      setCurrentTrack(0); // Reset to first track and pause
    } else if (currentTrack > index) {
      setCurrentTrack(currentTrack - 1);
    }
  };

  const currentTrackData = playlist[currentTrack] || { title: "No tracks", artist: "Upload to play" };

  return (
    <motion.div
      drag
      dragConstraints={{ 
        left: -(window.innerWidth - 350), 
        right: 0, 
        top: -(window.innerHeight - 250), 
        bottom: 0 
      }}
      dragMomentum={false}
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-8 right-8 z-[9000] w-80 bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-200/50 flex flex-col no-cursor overflow-hidden"
    >
      {/* Header / Drag Handle */}
      <div 
        className="bg-slate-50 border-b border-slate-100 text-slate-600 p-3 flex justify-between items-center cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Music className="w-4 h-4 text-sky-500" />
          <span>Vibes</span>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowPlaylist(!showPlaylist)}
            className={`transition-colors ${showPlaylist ? 'text-sky-500' : 'hover:text-sky-500'}`}
            title="Playlist"
          >
            <ListMusic className="w-4 h-4" />
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="hover:text-sky-500 transition-colors"
            title="Upload MP3"
          >
            <Upload className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setIsMinimized(!isMinimized)}
            className="hover:text-amber-500 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setIsVisible(false)}
            className="hover:text-rose-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hidden File Input */}
      <input 
        type="file" 
        accept="audio/*" 
        multiple 
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Custom MP3 Player */}
      <motion.div
        initial={false}
        animate={{ 
          height: isMinimized ? 0 : 'auto',
          opacity: isMinimized ? 0 : 1
        }}
        className="overflow-hidden bg-white flex flex-col"
      >
        <div className="p-5 flex flex-col items-center gap-4">
          {/* Track Info */}
          <div className="text-center w-full">
            <h3 className="font-bold text-slate-800 truncate">{currentTrackData.title}</h3>
            <p className="text-xs text-slate-500 mt-1">{currentTrackData.artist}</p>
          </div>

          {/* Progress Bar */}
          <div 
            className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden cursor-pointer"
            onClick={handleProgressClick}
          >
            <div 
              className="h-full bg-sky-400 transition-all duration-100 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          
          {/* Controls */}
          <div className="flex items-center gap-6 mt-2">
            <button 
              onClick={prevTrack} 
              className="text-slate-400 hover:text-sky-500 transition-colors"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            
            <button 
              onClick={togglePlay} 
              className="w-12 h-12 flex items-center justify-center bg-sky-50 text-sky-600 rounded-full hover:bg-sky-100 transition-colors shadow-sm"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-1" />
              )}
            </button>
            
            <button 
              onClick={nextTrack} 
              className="text-slate-400 hover:text-sky-500 transition-colors"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Hidden Audio Element */}
          {playlist.length > 0 && (
            <audio 
              ref={audioRef} 
              src={playlist[currentTrack]?.url} 
              onTimeUpdate={handleTimeUpdate}
              onEnded={nextTrack}
              preload="auto"
            />
          )}
        </div>

        {/* Playlist View */}
        <AnimatePresence>
          {showPlaylist && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-slate-100 bg-slate-50/50"
            >
              <div className="max-h-48 overflow-y-auto p-2 space-y-1">
                {playlist.map((track, idx) => (
                  <div
                    key={track.id || idx}
                    onClick={() => { setCurrentTrack(idx); setIsPlaying(true); }}
                    className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${currentTrack === idx ? 'bg-sky-100 text-sky-700' : 'hover:bg-slate-200/50 text-slate-600'}`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      {currentTrack === idx ? <Play className="w-4 h-4 shrink-0" /> : <Music className="w-4 h-4 shrink-0 opacity-50" />}
                      <div className="flex flex-col truncate">
                        <span className="text-sm font-medium truncate">{track.title}</span>
                        <span className="text-[10px] opacity-70 truncate">{track.artist}</span>
                      </div>
                    </div>
                    {typeof track.id === 'number' && (
                      <button
                        onClick={(e) => handleDeleteTrack(e, track.id, idx)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-500 transition-all shrink-0"
                        title="Delete track"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {playlist.length === 0 && (
                  <div className="p-4 text-center text-sm text-slate-400">
                    No tracks available.
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
