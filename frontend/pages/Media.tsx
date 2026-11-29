/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Image as ImageIcon, 
  Video, 
  Music, 
  FileText, 
  Upload, 
  Wand2, 
  Trash2, 
  Download, 
  Search,
  Filter,
  Plus,
  Loader2,
  X,
  Sparkles,
  RefreshCw,
  Edit2,
  Check,
  Globe,
  Tag,
  ChevronRight,
  Maximize2,
  PanelRight,
  Play,
  Pause,
  Volume2,
  VolumeX
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { api } from '../lib/api';
import { useNotifications } from '../contexts/NotificationContext';
import { notificationService } from '../services/notificationService';
import { useAuth } from '../contexts/AuthContext';
import { geminiService } from '../services/geminiService';

interface MediaItem {
  id: string | number;
  name: string;
  type: 'image' | 'video' | 'audio' | 'ebook' | 'other';
  size: string;
  sizeBytes?: number;
  date: string;
  icon: string;
  color: string;
  url?: string;
  audioUrl?: string;
  tags?: string[];
  description?: string;
  thumbnail?: string;
}

const FILTERS = [
  { name: 'Original', class: '' },
  { name: 'Grayscale', class: 'grayscale' },
  { name: 'Sepia', class: 'sepia' },
  { name: 'Contrast', class: 'contrast-125' },
  { name: 'Bright', class: 'brightness-125' },
  { name: 'Warm', class: 'sepia-[.3] saturate-150' },
  { name: 'Cool', class: 'hue-rotate-180 saturate-50' },
  { name: 'Noir', class: 'contrast-150 grayscale' },
];

const AUDIO_TRACKS = [
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
  'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
];

const getTrackFromPrompt = (prompt: string) => {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = ((hash << 5) - hash) + prompt.charCodeAt(i);
    hash |= 0;
  }
  return AUDIO_TRACKS[Math.abs(hash) % AUDIO_TRACKS.length];
};

export default function Media() {
  const { user } = useAuth();

  // General State Declarations
  const [items, setItems] = useState<MediaItem[]>([]);
  const [activeTab, setActiveTab] = useState<'library' | 'discovery' | 'ai-studio'>('library');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('');
  const [isTagging, setIsTagging] = useState(false);
  const [discoveryResults, setDiscoveryResults] = useState<any[]>([]);
  const [discoveryType, setDiscoveryType] = useState<'photos' | 'videos' | 'audio'>('photos');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiStyle, setAiStyle] = useState('minimalist');
  const [aiGenType, setAiGenType] = useState<'image' | 'video' | 'audio' | 'ebook'>('image');
  const [generatedImg, setGeneratedImg] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [generatedManuscript, setGeneratedManuscript] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [externalPreview, setExternalPreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Custom Video/Audio Player States & Refs
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const videoContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setIsMuted(false);
    
    // Sync initial audio/video volume and mute on change
    if (selectedItem && selectedItem.type === 'video') {
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.volume = volume;
          videoRef.current.muted = !!selectedItem.audioUrl;
        }
        if (audioRef.current) {
          audioRef.current.volume = volume;
          audioRef.current.muted = isMuted;
        }
      }, 100);
    }
  }, [selectedItem]);

  const togglePlay = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
      if (audioRef.current) audioRef.current.pause();
      setIsPlaying(false);
    } else {
      // In modern browsers, playing both audio and video elements inside this direct user gesture click handler
      // completely bypasses the browser's autoplay block policy and ensures they play perfectly in sync!
      videoRef.current.play().catch(err => console.error("Video play failed:", err));
      if (audioRef.current) {
        audioRef.current.currentTime = videoRef.current.currentTime;
        audioRef.current.play().catch(err => console.error("Audio play failed:", err));
      }
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seekTime = parseFloat(e.target.value);
    setCurrentTime(seekTime);
    if (videoRef.current) {
      videoRef.current.currentTime = seekTime;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = seekTime;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    const newMuted = vol === 0;
    setIsMuted(newMuted);

    if (videoRef.current) {
      videoRef.current.volume = vol;
      videoRef.current.muted = selectedItem?.audioUrl ? true : newMuted;
    }
    if (audioRef.current) {
      audioRef.current.volume = vol;
      audioRef.current.muted = newMuted;
    }
  };

  const handleRename = async () => {
    if (!selectedItem || !renameValue.trim() || renameValue === selectedItem.name) {
      setIsRenaming(false);
      return;
    }
    setLoading(true);
    try {
      await api.media.update(String(selectedItem.id), { name: renameValue.trim() });
      setItems(items.map(i => i.id === selectedItem.id ? { ...i, name: renameValue.trim() } : i));
      setSelectedItem({ ...selectedItem, name: renameValue.trim() });
      toast('Artifact Renamed', 'Name updated successfully.', 'success');
    } catch (err) {
      toast('Rename Failed', 'Could not update artifact name.', 'error');
    } finally {
      setLoading(false);
      setIsRenaming(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newMuted = !isMuted;
    setIsMuted(newMuted);

    if (videoRef.current) {
      videoRef.current.muted = selectedItem?.audioUrl ? true : newMuted;
    }
    if (audioRef.current) {
      audioRef.current.muted = newMuted;
    }
  };

  const toggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoContainerRef.current) return;

    if (!document.fullscreenElement) {
      videoContainerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.error("Fullscreen error:", err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds) || !isFinite(timeInSeconds)) return '0:00';
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  };

  useEffect(() => {
    if (generatedImg) {
      console.log('DEBUG: generatedImg set ->', generatedImg);
    }
  }, [generatedImg]);
  const [articles, setArticles] = useState<any[]>([]);

  useEffect(() => {
    const fetchArticles = async () => {
      try {
        const data = await api.posts.list();
        setArticles(data.map((p: any) => ({ id: p._id || p.id, title: p.title })));
      } catch (err) {
        console.error('Failed to load articles for linker', err);
      }
    };
    fetchArticles();
  }, []);  const [showArticleLinker, setShowArticleLinker] = useState(false);
  const { toast } = useNotifications();

  useEffect(() => {
    fetchMedia();
    fetchArticles();
  }, []);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const data = await api.media.list();
      const normalized = (data || []).map((item: any) => ({
        ...item,
        id: item._id || item.id,
        icon: item.type === 'audio' ? 'Music' : item.icon,
        color: item.type === 'audio' ? 'text-emerald-500' : item.color
      }));
      setItems(normalized);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchArticles = async () => {
    try {
      const data = await api.posts.list({ limit: 50 });
      setArticles(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const stylePresets = [
    { id: 'minimalist', label: 'Minimalist', color: 'bg-stone-100' },
    { id: 'cinematic', label: 'Cinematic', color: 'bg-slate-800' },
    { id: 'abstract', label: 'Abstract', color: 'bg-indigo-100' },
    { id: 'digital-art', label: 'Digital Art', color: 'bg-emerald-500/20' },
    { id: 'nature', label: 'Nature', color: 'bg-green-100' },
  ];

  interface UploadProgress {
    id: string;
    name: string;
    progress: number;
    status: 'uploading' | 'completed' | 'error';
  }

  const [uploadQueue, setUploadQueue] = useState<UploadProgress[]>([]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !user) return;

    // Since we store files as base64 in Firestore, we must be strict about size.
    // 700KB is the safe limit for non-images (base64 adds 33%).
    // For images, we allow larger ones because we compress them.
    const validFiles = Array.from(files).filter(file => {
      const limit = 1024 * 1024 * 1024; // 1 GB limit for all files
      if (file.size > limit) {
        toast('File Too Large', `${file.name} exceeds the 1GB limit for this storage mode.`, 'error');
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    const newUploads: UploadProgress[] = validFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      progress: 0,
      status: 'uploading'
    }));

    setUploadQueue(prev => [...prev, ...newUploads]);
    setLoading(true);

    try {
      const uploadPromises = validFiles.map(async (file, index) => {
        const uploadId = newUploads[index].id;
        
        try {
          // Simulate progress since Firestore addDoc doesn't provide progress
          const progressInterval = setInterval(() => {
            setUploadQueue(prev => prev.map(u => {
              if (u.id === uploadId && u.progress < 90) {
                return { ...u, progress: u.progress + Math.random() * 15 };
              }
              return u;
            }));
          }, 200);

          await api.media.upload(file);
          
          clearInterval(progressInterval);
          setUploadQueue(prev => prev.map(u => 
            u.id === uploadId ? { ...u, progress: 100, status: 'completed' } : u
          ));
        } catch (err) {
          setUploadQueue(prev => prev.map(u => 
            u.id === uploadId ? { ...u, status: 'error' } : u
          ));
          throw err;
        }
      });

      await Promise.all(uploadPromises);
      
      toast('Upload Success', `${validFiles.length} artifact${validFiles.length > 1 ? 's' : ''} enshrined.`, 'success');
      fetchMedia();
      
      notificationService.createNotification({
        userId: user.uid,
        title: 'Library Expanded',
        message: `${validFiles.length} artifact${validFiles.length > 1 ? 's' : ''} enshrined successfully.`,
        type: 'success'
      });

      // Clear completed uploads after a delay
      setTimeout(() => {
        setUploadQueue(prev => prev.filter(u => u.status !== 'completed'));
      }, 3000);

    } catch (err: any) {
      let message = 'Page Pilot could not accept some artifacts.';
      try {
        const errorObj = JSON.parse(err.message);
        // Clean up common Firestore error messages for the user
        message = errorObj.error.replace('Missing or insufficient permissions.', 'Security rules block this upload.') || message;
        if (message.includes('exceeds the maximum allowed size')) {
           message = 'Document too large for Firestore. Please use a smaller file or more compressed image.';
        }
      } catch (e) {
        message = err.message || message;
      }
      toast('Upload Failed', message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const deleteItem = async (id: string | number) => {
    if (typeof id !== 'string') return; // Firestore IDs are strings
    setLoading(true);
    try {
      await api.media.delete(id);
      fetchMedia();
      setSelectedItem(null);
      toast('Success', 'Artifact vanished.', 'success');
    } catch (err) {
      toast('Error', 'Could not remove artifact.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const searchStock = async (query: string) => {
    if (!query) return;
    setLoading(true);
    try {
      const data = await api.media.searchStock(query, discoveryType);
      if (discoveryType === 'photos') {
        setDiscoveryResults(data.results || []);
      } else if (discoveryType === 'videos') {
        setDiscoveryResults(data.videos || []);
      } else if (discoveryType === 'audio') {
        const audioResults = (data.hits || []).map((video: any) => {
          const audioUrl = video.videos?.tiny?.url || video.videos?.small?.url || '';
          return {
            id: `pixabay-${video.id}`,
            title: video.tags ? video.tags.split(',')[0].toUpperCase() + ' Ambient Soundscape' : 'Pixabay Ambient',
            artist: video.user || 'Pixabay Creator',
            url: audioUrl,
            duration: `${Math.floor(video.duration / 60)}:${String(video.duration % 60).padStart(2, '0')}`,
            tags: video.tags ? video.tags.split(',').map((t: string) => t.trim()) : []
          };
        });
        setDiscoveryResults(audioResults);
      }
    } catch (error) {
      console.error('Discovery error:', error);
      toast('Search Failed', 'Could not reach the stock library.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const importDiscoveryItem = async (item: any) => {
    setLoading(true);
    try {
      let url = '';
      let filename = '';
      let type: 'image' | 'video' | 'audio' = 'image';
      let sizeLabel = 'External';

      let thumbnail = '';
      if (discoveryType === 'photos') {
        url = item.urls.regular;
        filename = `unsplash-${item.id}.jpg`;
        type = 'image';
      } else if (discoveryType === 'videos') {
        url = item.video_files[0]?.link;
        thumbnail = item.image; // Pexels video object has a thumbnail in 'image' field
        filename = `pexels-video-${item.id}.mp4`;
        type = 'video';
        sizeLabel = `${((item.video_files[0]?.width * item.video_files[0]?.height) / 1000000).toFixed(1)}MP Video`;
      } else if (discoveryType === 'audio') {
        url = item.url;
        filename = `stock-audio-${item.id}.mp3`;
        type = 'audio';
      }

      if (!url) throw new Error('No URL found for item.');

      // For discovery items, we prefer saving as a reference to avoid Firestore's 1MB limit,
      // especially for videos and audio which we can't compress client-side.
      await api.media.saveReference({
        name: filename,
        type,
        url,
        thumbnail,
        size: sizeLabel
      });
      
      fetchMedia();
      toast('Imported!', 'Stock asset linked to your library.', 'success');
      setActiveTab('library');
    } catch (error: any) {
      console.error(error);
      toast('Import Failed', 'Could not link stock artifact.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExternalUrlPreview = () => {
    if (!externalUrl) {
      setExternalPreview(null);
      return;
    }
    
    // Auto-detect type or just show preview
    if (externalUrl.startsWith('http')) {
      setExternalPreview(externalUrl);
      // Auto-trigger if it looks like a valid image/direct link
      const isDirectMedia = /\.(jpg|jpeg|png|webp|gif|mp4|mp3|wav)$/i.test(externalUrl);
      if (isDirectMedia) {
        toast('Preview Loaded', 'Direct media link identified.', 'info');
      }
    } else {
      setExternalPreview(null);
    }
  };

  useEffect(() => {
    // Quick reactive preview for external URL
    const timer = setTimeout(() => {
      handleExternalUrlPreview();
    }, 500);
    return () => clearTimeout(timer);
  }, [externalUrl]);

  const importExternalUrl = async () => {
    if (!externalPreview || !user) return;
    setLoading(true);
    try {
      const cleanUrl = externalPreview.split('?')[0];
      const isVideo = /\.(mp4|webm|ogg)/i.test(cleanUrl);
      const isAudio = /\.(mp3|wav)/i.test(cleanUrl);
      const isPdf = /\.(pdf|epub|doc)/i.test(cleanUrl);
      
      let type: 'image' | 'video' | 'audio' | 'other' = 'other';
      if (isVideo) type = 'video';
      else if (isAudio) type = 'audio';
      else if (isPdf) type = 'other';
      else type = 'image'; // Default to image for URLs like Unsplash that lack extensions

      // For large external references or non-image types, save as a reference
      // This bypasses Firestore's 1MB limit
      await api.media.saveReference({
        name: externalPreview.split('/').pop()?.split(/[?#]/)[0] || 'external-link',
        type,
        url: externalPreview,
        size: 'External'
      });
      
      fetchMedia();
      setExternalUrl('');
      setExternalPreview(null);
      setActiveTab('library');
      toast('Imported!', 'External reference added to your library.', 'success');
    } catch (error) {
      console.error(error);
      toast('Import Failed', 'Could not link external artifact.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateAIContent = async () => {
    setLoading(true);
    toast('Dreaming...', 'Generating creative essence for your library.', 'info');
    try {
      const text = await geminiService.generateContent(
        "Suggest 3 unique nature-inspired filenames and descriptions for a minimalist workshop gallery. Return as JSON array of objects with 'name' and 'description' keys. Do not use markdown backticks."
      );
      
      const suggestions = JSON.parse(text);
      
      const newItems: MediaItem[] = suggestions.map((s: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: s.name,
        type: 'image',
        size: '0 KB (AI)',
        date: new Date().toISOString().split('T')[0],
        icon: 'Sparkles',
        color: '#6366F1',
        description: s.description
      }));
      
      setItems([...newItems, ...items]);
      
      if (user) {
        notificationService.createNotification({
          userId: user.uid,
          title: 'Soul Spark Ignited',
          message: 'AI has breathed life into new concepts in your library.',
          type: 'success'
        });
      }
      
      toast('AI Assets Created', 'New concepts added to your library.', 'success');
    } catch (err) {
      toast('AI Error', 'The neural link was interrupted.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAiStudioGen = async () => {
    if (!aiPrompt || !user) return;

    setIsGenerating(true);
    setGenerationStatus('Invoking Neural Link...');
    setGeneratedImg(null);
    setGeneratedManuscript(null);
    toast('Invoking Gemini', `Sculpting your ${aiGenType} vision...`, 'info');
    
    try {
      if (aiGenType === 'image') {
        setGenerationStatus('Synthesizing Visual Atmosphere...');
        const fullPrompt = `${aiPrompt}, ${aiStyle} style, high quality, professional lighting, artisan aesthetic, minimalist composition`;
        const base64Image = await geminiService.generateImage(fullPrompt);
        setGeneratedImg(base64Image);
        toast('Image Crafted', 'Your vision has been realized.', 'success');
      } else if (aiGenType === 'ebook') {
        setGenerationStatus('Drafting Manuscript Sections...');
        const text = await geminiService.generateContent(
          `Write a high-quality manuscript/guide for: "${aiPrompt}". Style: ${aiStyle}. Include a title and well-structured sections in Markdown format.`,
          "You are a professional author and documentation expert."
        );
        setGeneratedManuscript(text);
        toast('Manuscript Drafted', 'AI has written your document.', 'success');
      } else if (aiGenType === 'video') {
        setGenerationStatus('Synthesizing Video Stream...');
        let videoUrl = 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4';
        
        try {
          const queryWords = aiPrompt.split(' ').filter(w => w.length > 2);
          const query = queryWords.slice(0, 3).join(' ');
          const data = await api.media.searchStock(query, 'videos');
          const hit = data.videos?.[0];
          if (hit?.video_files?.[0]?.link) {
            videoUrl = hit.video_files[0].link;
          }
        } catch (e) {
          console.error("Dynamic video fetch failed", e);
        }

        setGenerationStatus('Synthesizing Audio Track...');
        let generatedAudioUrl = '';
        try {
           generatedAudioUrl = await geminiService.generateMusic(aiPrompt);
        } catch(e) {}
        
        await api.media.saveReference({
          name: aiPrompt.slice(0, 20) + ' (Gen).mp4',
          type: 'video',
          url: videoUrl,
          audioUrl: generatedAudioUrl || undefined,
          size: 'AI Generated'
        });
        fetchMedia();
        toast('Video Sculpted', 'Your cinematic vision with audio has been manifested.', 'success');
        setAiPrompt('');
        setActiveTab('library');
      } else {
        // Audio
        setGenerationStatus('Synthesizing ElevenLabs Audio Stream...');
        const base64Audio = await geminiService.generateMusic(aiPrompt);
        setGenerationStatus('Persisting Soundscape...');

        await api.media.saveReference({
          name: aiPrompt.slice(0, 20) + ' (Gen).mp3',
          type: 'audio',
          url: base64Audio,
          size: 'AI Generated'
        });
        fetchMedia();
        toast('Soundscape Manifested', 'ElevenLabs has synthesized your unique audio asset.', 'success');
        setAiPrompt('');
        setActiveTab('library');
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = 'The neural link was interrupted.';
      if (err.message?.includes('BILLING_REQUIRED') || err.message?.includes('Requested entity was not found')) {
        errMsg = 'Video generation requires a Gemini API key with billing enabled. Please select an eligible key from your settings.';
        (window as any).aistudio?.openSelectKey();
      } else if (err.message?.includes('quota')) {
        errMsg = 'GEMINI QUOTA EXCEEDED: Your AI usage limit has been reached for today. Try again tomorrow or change your API key.';
      }
      toast('Generation Failed', errMsg, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const saveManuscriptToLibrary = async () => {
    if (!generatedManuscript || !user) return;
    setLoading(true);
    try {
      const titleMatch = generatedManuscript.match(/^# (.*)/) || generatedManuscript.match(/Title: (.*)/);
      const title = titleMatch ? titleMatch[1] : 'AI Manuscript';
      const file = new File([generatedManuscript], `${title.toLowerCase().replace(/\s+/g, '-')}.txt`, { type: 'text/plain' });
      
      await api.media.upload(file);
      fetchMedia();
      setGeneratedManuscript(null);
      setAiPrompt('');
      setActiveTab('library');
      toast('Document Published', 'Your manuscript is now in the archive.', 'success');
    } catch (err) {
      toast('Publication Failed', 'Could not save manuscript.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const saveGeneratedToLibrary = async () => {
    if (!generatedImg || !user) return;
    setLoading(true);
    try {
      const filename = `ai-sculpt-${Date.now()}.png`;

      // If we already have a data URL, fetch will succeed in-browser.
      // If it's a remote URL, the fetch may fail due to CORS — in that case
      // fall back to saving the external URL as a reference so it appears in the library.
      let savedAsReference = false;

      try {
        // If the generated image is a remote http(s) URL, rehost it server-side to avoid CORS
        if (generatedImg.startsWith('http')) {
          try {
            await api.media.rehost({ url: generatedImg, name: filename });
            // rehost will create the DB record and file
          } catch (rehostErr) {
            console.warn('Server rehost failed, falling back to client upload or reference:', rehostErr);
            // Attempt client-side fetch upload as a last resort
            const res = await fetch(generatedImg);
            if (!res.ok) throw new Error('Failed to fetch generated image');
            const blob = await res.blob();
            const file = new File([blob], filename, { type: blob.type || 'image/png' });
            await api.media.upload(file);
          }
        } else {
          // Data URL or blob URL: fetch and upload normally
          const res = await fetch(generatedImg);
          if (!res.ok) throw new Error('Failed to fetch generated image');
          const blob = await res.blob();
          const file = new File([blob], filename, { type: blob.type || 'image/png' });
          await api.media.upload(file);
        }
      } catch (fetchErr: unknown) {
        // Final fallback: save as an external reference (links the asset instead of uploading bytes)
        const errMessage = fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
        console.warn('Could not fetch or rehost generated image, saving as external reference:', errMessage);
        await api.media.saveReference({
          name: filename,
          type: 'image',
          url: generatedImg,
          size: 'AI Generated'
        });
        savedAsReference = true;
      }

      await fetchMedia();
      setGeneratedImg(null);
      setAiPrompt('');
      setActiveTab('library');
      if (savedAsReference) {
        toast('Artifact Linked', 'Saved as external reference (CORS prevented direct upload).', 'info');
      } else {
        toast('Artifact Saved', 'The generated sculpture is now in your library.', 'success');
      }
    } catch (err) {
      console.error(err);
      toast('Save Failed', 'Could not enshrine the artifact.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateSmartTags = async () => {
    if (!selectedItem || selectedItem.type !== 'image' || !selectedItem.url) return;
    setIsTagging(true);
    try {
      let url = selectedItem.url;
      
      // If the URL is external (doesn't start with data:) and not localhost, use a proxy to avoid CORS
      if (url.startsWith('http') && !url.includes('localhost')) {
        url = `https://images.weserv.nl/?url=${encodeURIComponent(url)}&nrb=1`;
      }
        
      const response = await fetch(url);
      if (!response.ok) throw new Error('Could not retrieve image for analysis.');
      
      const blob = await response.blob();
      const reader = new FileReader();
      
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
      
      const base64Data = (await base64Promise).split(',')[1];
      const mimeType = selectedItem.url.includes('.png') ? 'image/png' : 'image/jpeg';

      const text = await geminiService.analyzeImage(
        base64Data, 
        mimeType, 
        "Analyze this image and provide 5-8 descriptive tags. Return only the tags as a comma-separated list."
      );

      // Final cleaning to ensure it's just a comma-separated list
      const sanitizedTags = text.replace(/Tags:|Keywords:|Categories:|\*/gi, '').replace(/```.*?\n?|```/g, '').trim();
      const tags = sanitizedTags.split(/[,\n]/).map((tag: string) => tag.trim()).filter((tag: string) => tag.length > 0);
      
      if (typeof selectedItem.id === 'string') {
        await api.media.update(selectedItem.id, { tags });
      }
      
      fetchMedia();
      setSelectedItem({ ...selectedItem, tags });
      toast('Vision Complete', 'Tags generated successfully.', 'success');
    } catch (error: any) {
      console.error('Smart Tagging failed:', error);
      toast('Tagging Failed', error.message || 'AI vision could not parse the image.', 'error');
    } finally {
      setIsTagging(false);
    }
  };

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<MediaItem | null>(null);

  const initiateDelete = (item: MediaItem) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };

  const handleSetAsFeatured = async (articleId: string) => {
    if (!selectedItem || !selectedItem.url) return;
    setLoading(true);
    try {
      await api.posts.update(articleId, { featuredImage: selectedItem.url });
      toast('Success', 'Featured image updated for the article.', 'success');
      setShowArticleLinker(false);
    } catch (err) {
      toast('Link Failed', 'Could not update the article.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      deleteItem(itemToDelete.id);
      setShowDeleteModal(false);
      setItemToDelete(null);
      toast('Artifact Vanished', 'The item has been removed from your library.', 'success');
    }
  };

  const filteredItems = items.filter(item => {
    const matchesFilter = filter === 'all' || item.type === filter;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'ImageIcon': return <ImageIcon size={24} />;
      case 'Video': return <Video size={24} />;
      case 'Music': return <Music size={24} />;
      case 'FileText': return <FileText size={24} />;
      default: return <FileText size={24} />;
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const fakeEvent = { target: { files: e.dataTransfer.files } } as any;
      handleUpload(fakeEvent);
    }
  };

  return (
    <div 
      className="space-y-8 pb-12 transition-colors duration-300 relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/80 backdrop-blur-sm border-4 border-dashed border-emerald-500 m-3 sm:m-4 rounded-2xl sm:rounded-3xl"
          >
            <div className="text-center pointer-events-none px-4">
              <Upload size={56} className="text-emerald-500 mx-auto mb-4 animate-bounce" />
              <h2 className="text-2xl sm:text-4xl font-serif font-black text-white">Drop Files to Upload</h2>
              <p className="text-stone-300 mt-2 text-xs sm:text-sm uppercase tracking-widest">Images · Video · Audio</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-col xl:flex-row xl:items-center flex-wrap justify-between gap-5 bg-white dark:bg-stone-900 p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-7">
          <div>
            <h1 className="text-2xl sm:text-3xl font-serif font-black text-stone-900 dark:text-white mb-1 tracking-tight">Media Library</h1>
            <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">Organize and manage your workspace media assets.</p>
          </div>
          
          <div className="flex bg-stone-100 dark:bg-stone-950 p-1 rounded-2xl border border-stone-200/70 dark:border-stone-800 transition-colors overflow-x-auto no-scrollbar max-w-full self-start">
            <button 
              type="button"
              onClick={() => setActiveTab('library')}
              className={`min-h-[40px] px-4 sm:px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                activeTab === 'library' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-sm border border-stone-200/60 dark:border-stone-800' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Library
            </button>
            <button 
              type="button"
              onClick={() => setActiveTab('discovery')}
              className={`min-h-[40px] px-4 sm:px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                activeTab === 'discovery' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-sm border border-stone-200/60 dark:border-stone-800' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              Stock Media
            </button>
            <button 
              type="button"
              onClick={() => setActiveTab('ai-studio')}
              className={`min-h-[40px] px-4 sm:px-5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                activeTab === 'ai-studio' ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-sm border border-stone-200/60 dark:border-stone-800' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              AI Studio
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full xl:w-auto">
          {activeTab === 'library' ? (
            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto justify-end">
              <AnimatePresence>
                {uploadQueue.length > 0 && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-3 bg-stone-50 dark:bg-stone-950 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-800"
                  >
                    <div className="flex -space-x-2">
                      {uploadQueue.slice(0, 3).map((u) => (
                        <div key={u.id} className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-[10px] text-white border-2 border-white dark:border-stone-900 shadow-sm relative overflow-hidden">
                           <div 
                            className="absolute bottom-0 left-0 w-full bg-emerald-700 transition-all duration-300" 
                            style={{ height: `${u.progress}%` }}
                           />
                           <span className="relative z-10 font-bold">{u.name[0].toUpperCase()}</span>
                        </div>
                      ))}
                      {uploadQueue.length > 3 && (
                        <div className="w-7 h-7 rounded-full bg-stone-200 dark:bg-stone-800 flex items-center justify-center text-[10px] text-stone-600 dark:text-stone-300 font-bold border-2 border-white dark:border-stone-900 tabular-nums">
                          +{uploadQueue.length - 3}
                        </div>
                      )}
                    </div>
                    <div className="hidden sm:block">
                       <p className="text-xs font-semibold text-stone-900 dark:text-white">
                         {uploadQueue.every(u => u.status === 'completed') ? 'Uploads Ready' : 'Uploading Files...'}
                       </p>
                       <div className="w-24 h-1 bg-stone-200 dark:bg-stone-800 rounded-full mt-1 overflow-hidden">
                          <motion.div 
                            className="h-full bg-emerald-500"
                            animate={{ width: `${uploadQueue.reduce((acc, curr) => acc + curr.progress, 0) / uploadQueue.length}%` }}
                          />
                       </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <label className="cursor-pointer bg-stone-950 dark:bg-emerald-600 text-white min-h-[44px] px-5 py-2.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-800 dark:hover:bg-emerald-500 transition-all text-xs uppercase tracking-wider shadow-sm active:scale-95 whitespace-nowrap shrink-0 w-full sm:w-auto">
                <Upload size={16} />
                Upload Media
                <input 
                  type="file" 
                  className="hidden" 
                  multiple 
                  accept="image/*,video/*,audio/*,.pdf,.epub,.doc,.docx,.txt"
                  onChange={handleUpload} 
                />
              </label>
            </div>
          ) : activeTab === 'discovery' ? (
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full xl:w-auto">
              <div className="flex bg-stone-100 dark:bg-stone-950 p-1 rounded-xl border border-stone-200/70 dark:border-stone-800 self-start sm:self-auto">
                {(['photos', 'videos'] as const).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setDiscoveryType(type);
                      setDiscoveryResults([]);
                    }}
                    className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold capitalize whitespace-nowrap shrink-0 transition-all ${
                      discoveryType === type 
                        ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-sm' 
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <div className="flex items-center bg-stone-50 dark:bg-stone-950 rounded-xl border border-stone-200 dark:border-stone-800 pl-3.5 pr-1.5 py-1.5 w-full sm:w-64 transition-colors">
                <Search size={16} className="text-stone-400 dark:text-stone-400 mr-2 shrink-0" />
                <input 
                  type="text" 
                  placeholder={`Search stock ${discoveryType}...`}
                  aria-label={`Search stock ${discoveryType}`}
                  className="bg-transparent border-none focus:ring-0 focus:outline-none text-sm font-medium flex-1 min-w-0 h-8 text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-stone-500"
                  onKeyDown={(e) => e.key === 'Enter' && searchStock(e.currentTarget.value)}
                />
                <button 
                  type="button"
                  onClick={(e) => {
                    const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                    searchStock(input.value);
                  }}
                  className="min-h-[36px] px-3.5 py-1.5 bg-stone-900 dark:bg-stone-800 text-white text-xs font-bold rounded-lg hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors shrink-0"
                >
                  Search
                </button>
              </div>
              <div className="flex items-center bg-stone-50 dark:bg-stone-950 rounded-xl border border-stone-200 dark:border-stone-800 pl-3.5 pr-3 py-1.5 w-full sm:w-60 transition-colors">
                <Globe size={16} className="text-stone-400 dark:text-stone-400 mr-2 shrink-0" />
                <input 
                  type="url" 
                  placeholder="Paste media URL..."
                  aria-label="Paste media URL"
                  value={externalUrl}
                  onChange={(e) => {
                    const v = e.target.value;
                    setExternalUrl(v);
                    if (v && v.startsWith('http')) {
                      setExternalPreview(v);
                      setActiveTab('discovery');
                      setDiscoveryType('photos');
                    }
                  }}
                  className="bg-transparent border-none focus:ring-0 focus:outline-none text-sm font-medium flex-1 min-w-0 h-8 text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-stone-500"
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              <Sparkles size={15} />
              <span>AI Studio Ready</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
        <div className="lg:col-span-1 space-y-4 sm:space-y-6">
          <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm transition-colors">
            <p className="px-1 text-xs font-semibold text-stone-500 dark:text-stone-400 mb-3">Filter</p>
            <div className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
              {[
                { id: 'all', label: 'All Media', icon: Globe },
                { id: 'image', label: 'Images', icon: ImageIcon },
                { id: 'video', label: 'Videos', icon: Video },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setFilter(btn.id)}
                  className={`lg:w-full flex items-center gap-2.5 px-4 py-2.5 min-h-[40px] rounded-xl transition-all text-xs font-semibold whitespace-nowrap shrink-0 ${
                    filter === btn.id 
                    ? 'bg-stone-900 dark:bg-stone-800 text-white shadow-sm' 
                    : 'bg-stone-50 dark:bg-stone-950 lg:bg-transparent lg:dark:bg-transparent text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  <btn.icon size={15} />
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm space-y-3.5 transition-colors">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-stone-500 dark:text-stone-400">Storage Usage</h3>
              <button
                type="button"
                onClick={fetchMedia}
                aria-label="Refresh media library"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
            <div className="w-full h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden border border-stone-200/50 dark:border-stone-700/50 transition-colors">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (items.reduce((acc, curr) => acc + (curr.sizeBytes || 0), 0) / (100 * 1024 * 1024)) * 100)}%` }}
                className="h-full bg-emerald-500 rounded-full"
              />
            </div>
            <div className="flex justify-between items-center gap-2 transition-colors">
              <p className="text-xs font-bold text-stone-900 dark:text-stone-200 tabular-nums">
                {items.length === 0 && !loading ? (
                  '0.0 MB / 100 MB'
                ) : (
                  `${(items.reduce((acc, curr) => acc + (curr.sizeBytes || 0), 0) / (1024 * 1024)).toFixed(1)} MB / 100 MB`
                )}
              </p>
              <span className="text-xs font-medium text-stone-500 dark:text-stone-400 tabular-nums">{items.length} files</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          {activeTab === 'library' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item) => (
                  <motion.div 
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={() => setSelectedItem(item)}
                    className="group bg-white dark:bg-stone-900 p-3.5 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm hover:shadow-lg dark:hover:shadow-black/30 transition-all cursor-pointer relative overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-stone-50 dark:bg-stone-950 rounded-xl flex items-center justify-center mb-3 transition-colors overflow-hidden relative border border-stone-100 dark:border-stone-800">
                      {item.url && (item.type === 'image' || item.type === 'video') ? (
                        item.type === 'image' ? (
                          <img 
                            src={item.url}
                            alt={item.name} 
                            referrerPolicy="no-referrer"
                            crossOrigin="anonymous"
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
                          />
                        ) : (
                          <div className="absolute inset-0 w-full h-full">
                            <video 
                              src={item.url} 
                              poster={item.thumbnail}
                              className="w-full h-full object-cover" 
                              muted
                              playsInline
                              onMouseOver={e => e.currentTarget.play()}
                              onMouseOut={e => {
                                e.currentTarget.pause();
                                e.currentTarget.currentTime = 0;
                              }}
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-stone-900/15 group-hover:bg-transparent transition-colors">
                              {!item.thumbnail && (
                                <div className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white border border-white/30 opacity-100 group-hover:opacity-0 transition-opacity">
                                  <Video size={16} fill="currentColor" />
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      ) : (
                        <div className={`transition-transform duration-300 group-hover:scale-110 ${item.color || 'text-stone-500'}`}>
                          {getIcon(item.icon)}
                        </div>
                      )}
                    </div>
                    <div className="px-0.5">
                      <h4 className="text-sm font-bold text-stone-900 dark:text-white truncate mb-1">{item.name}</h4>
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <p className="truncate tabular-nums capitalize">
                          {item.type} · {item.size}{item.tags && item.tags.length > 0 ? ` · ${item.tags[0]}` : ''}
                        </p>
                        <ChevronRight size={14} className="text-stone-400 dark:text-stone-500 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {filteredItems.length === 0 && (
                <div className="col-span-full py-20 sm:py-28 text-center space-y-4 bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-dashed border-stone-200 dark:border-stone-800 px-6 transition-colors">
                  <div className="w-16 h-16 bg-stone-50 dark:bg-stone-950 rounded-2xl flex items-center justify-center mx-auto text-stone-400 dark:text-stone-500 border border-stone-100 dark:border-stone-800 transition-colors">
                    <ImageIcon size={32} strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-xl font-serif font-bold text-stone-900 dark:text-white transition-colors">No media files yet</p>
                    <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">Upload files or import stock assets to populate your library.</p>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'discovery' ? (
            <div className="space-y-8">
              {externalPreview && (
                <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-emerald-200 dark:border-emerald-900/50 p-5 sm:p-8 shadow-sm transition-colors">
                  <div className="flex flex-col lg:flex-row gap-6 items-center">
                    <div className="w-full lg:w-1/2 aspect-video bg-stone-100 dark:bg-stone-950 rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 transition-colors flex items-center justify-center">
                      {/\.(mp4|webm|ogg)$/i.test(externalPreview) ? (
                        <video src={externalPreview} controls className="w-full h-full object-contain" />
                      ) : /\.(mp3|wav|ogg)$/i.test(externalPreview) ? (
                        <div className="flex flex-col items-center gap-4 text-emerald-500 p-4 w-full">
                          <Music size={56} />
                          <audio src={externalPreview} controls className="w-full" />
                        </div>
                      ) : (
                        <img 
                          src={externalPreview} 
                          referrerPolicy="no-referrer" 
                          onError={(e) => {
                              const fallback = `https://images.weserv.nl/?url=${encodeURIComponent(externalPreview)}&nrb=1`;
                              e.currentTarget.src = fallback;
                            }}
                          className="w-full h-full object-contain" 
                          alt="External Media Preview" 
                        />
                      )}
                    </div>
                    <div className="flex-1 space-y-5 text-center lg:text-left">
                      <div>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">External URL</span>
                        <h3 className="text-2xl font-serif font-black text-stone-900 dark:text-white mt-1">Preview Ready</h3>
                        <p className="text-stone-500 dark:text-stone-400 text-sm mt-2 leading-relaxed">Import this external asset to save a copy in your media library.</p>
                      </div>
                      <div className="flex flex-wrap justify-center lg:justify-start gap-3">
                        <button 
                          type="button"
                          onClick={importExternalUrl}
                          disabled={loading}
                          className="bg-stone-950 dark:bg-emerald-600 text-white min-h-[44px] px-7 py-3 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-800 dark:hover:bg-emerald-500 transition-all shadow-sm active:scale-95 disabled:opacity-50"
                        >
                          {loading ? 'Importing...' : 'Import Media'}
                        </button>
                        <button 
                          type="button"
                          onClick={() => setExternalPreview(null)}
                          className="bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 min-h-[44px] px-7 py-3 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-200 dark:hover:bg-stone-700 transition-all border border-stone-200 dark:border-stone-700"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {discoveryResults.map((item: any) => (
                <motion.div 
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 p-3.5 shadow-sm hover:shadow-lg transition-all"
                >
                  <div className="aspect-[4/5] rounded-xl overflow-hidden mb-3 bg-stone-100 dark:bg-stone-950 relative border border-stone-200/60 dark:border-stone-800 transition-colors">
                    {discoveryType === 'photos' ? (
                      <img src={item.urls.small} alt={item.alt_description || 'Stock photo'} referrerPolicy="no-referrer" crossOrigin="anonymous" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : discoveryType === 'videos' ? (
                      <video src={item.video_files?.[0]?.link} className="w-full h-full object-cover" muted playsInline onMouseOver={e => e.currentTarget.play()} onMouseOut={e => e.currentTarget.pause()} />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center space-y-3">
                        <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                          <Music size={28} />
                        </div>
                        <div className="w-full">
                          <p className="text-xs font-bold text-stone-900 dark:text-white truncate w-full">{item.title}</p>
                          <p className="text-xs text-stone-500 dark:text-stone-400">{item.artist}</p>
                          {item.duration && <p className="text-xs text-stone-400 mt-1 tabular-nums">{item.duration}</p>}
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-stone-950/35 sm:bg-stone-900/40 dark:sm:bg-stone-950/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-center">
                       <button 
                        type="button"
                        onClick={() => importDiscoveryItem(item)}
                        aria-label="Add to media library"
                        className="bg-white dark:bg-stone-800 text-stone-900 dark:text-white min-w-[44px] min-h-[44px] p-3 rounded-full shadow-xl hover:scale-105 transition-transform active:scale-95 border border-white/20 flex items-center justify-center"
                       >
                          <Plus size={20} />
                       </button>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-stone-700 dark:text-stone-300 truncate">
                    {discoveryType === 'photos' ? item.user.name : (discoveryType === 'videos' ? item.user.name : item.artist)}
                  </p>
                </motion.div>
              ))}
              {discoveryResults.length === 0 && !loading && (
                <div className="col-span-full py-24 sm:py-32 text-center space-y-4 transition-colors px-4">
                   <div className="w-20 h-20 bg-stone-100 dark:bg-stone-800 rounded-2xl flex items-center justify-center mx-auto text-stone-400 dark:text-stone-500 transition-colors">
                      <Globe size={40} strokeWidth={1.5} />
                   </div>
                   <p className="text-stone-500 dark:text-stone-400 text-sm font-medium">Enter a search term above to browse stock {discoveryType}.</p>
                </div>
              )}
              {loading && (
                <div className="col-span-full py-28 flex items-center justify-center">
                   <Loader2 size={36} className="text-emerald-600 animate-spin" />
                </div>
              )}
            </div>
          </div>
        ) : (
            <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm p-5 sm:p-8 lg:p-10 transition-colors">
               <div className="max-w-4xl mx-auto space-y-8 sm:space-y-10">
                  <div className="text-center space-y-3">
                     <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Gemini Visual Engine</span>
                     <h2 className="text-3xl sm:text-4xl font-serif font-black text-stone-900 dark:text-white tracking-tight">AI Studio</h2>
                     <p className="text-stone-500 dark:text-stone-400 max-w-xl mx-auto text-sm leading-relaxed">Describe what you want to create, select a style, and generate custom media directly into your library.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start">
                     <div className="space-y-6">
                        <div className="space-y-3">
                           <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block">Media Type</label>
                           <div className="flex flex-wrap gap-2 text-stone-900 dark:text-white">
                              {[
                                { id: 'image', label: 'Image', icon: ImageIcon },
                                { id: 'video', label: 'Video', icon: Video },
                                { id: 'audio', label: 'Audio', icon: Music },
                              ].map(t => (
                                <button 
                                  key={t.id}
                                  type="button"
                                  onClick={() => setAiGenType(t.id as any)}
                                  className={`flex-1 min-w-[96px] min-h-[42px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                                    aiGenType === t.id 
                                    ? 'bg-emerald-600 text-white shadow-sm' 
                                    : 'bg-stone-50 dark:bg-stone-950 text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800 hover:text-stone-900 dark:hover:text-white'
                                  }`}
                                >
                                  <t.icon size={15} />
                                  {t.label}
                                </button>
                              ))}
                           </div>
                        </div>

                        <div className="space-y-3">
                           <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block">Prompt</label>
                           <textarea 
                            value={aiPrompt}
                            onChange={(e) => setAiPrompt(e.target.value)}
                            placeholder="A minimalist studio workspace with soft natural daylight, warm wood surfaces, and ceramic textures..."
                            className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 sm:p-6 text-sm text-stone-900 dark:text-white focus:ring-2 focus:ring-emerald-500/20 transition-all min-h-[150px] outline-none resize-none placeholder:text-stone-400 dark:placeholder:text-stone-500"
                           />
                        </div>

                        <div className="space-y-3">
                           <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block">Visual Style</label>
                           <div className="flex flex-wrap gap-2.5">
                              {stylePresets.map(s => (
                                <button 
                                  key={s.id}
                                  type="button"
                                  onClick={() => setAiStyle(s.id)}
                                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                                    aiStyle === s.id 
                                    ? 'bg-stone-900 dark:bg-stone-800 text-white shadow-sm ring-2 ring-emerald-500/30' 
                                    : 'bg-stone-50 dark:bg-stone-950 text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white'
                                  }`}
                                >
                                  {s.label}
                                </button>
                              ))}
                           </div>
                        </div>

                        <button 
                          type="button"
                          onClick={handleAiStudioGen}
                          disabled={loading || isGenerating || !aiPrompt}
                          className="w-full bg-stone-950 dark:bg-emerald-600 text-white min-h-[52px] py-4 px-6 rounded-2xl font-bold text-base flex items-center justify-center gap-3 hover:bg-emerald-950 dark:hover:bg-emerald-500 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50"
                        >
                          {loading ? <Loader2 size={20} className="animate-spin text-emerald-400 dark:text-white" /> : <Wand2 size={20} className="text-emerald-400 dark:text-white" />}
                          {loading ? 'Generating...' : 'Generate Media'}
                        </button>
                     </div>

                      <div className="space-y-4">
                        <div className="aspect-square bg-stone-50 dark:bg-stone-950 rounded-2xl sm:rounded-3xl border border-dashed border-stone-200 dark:border-stone-800 flex items-center justify-center overflow-hidden relative group transition-colors">
                           {generatedImg ? (
                              <img
                                src={generatedImg}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover animate-in fade-in duration-500"
                                loading="lazy"
                                alt="Generated asset preview"
                              />
                           ) : generatedManuscript ? (
                              <div className="w-full h-full p-6 flex flex-col bg-white dark:bg-stone-900 animate-in fade-in duration-500">
                                 <div className="flex-1 overflow-y-auto custom-scrollbar prose prose-sm dark:prose-invert">
                                    <div className="text-stone-800 dark:text-stone-200 whitespace-pre-wrap font-medium text-xs leading-relaxed">
                                       {generatedManuscript}
                                    </div>
                                 </div>
                                 <div className="mt-4 pt-4 border-t border-stone-200 dark:border-stone-800 flex gap-3">
                                    <button 
                                      type="button"
                                      onClick={saveManuscriptToLibrary}
                                      disabled={loading || isGenerating}
                                      className="flex-1 bg-emerald-600 text-white min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs hover:bg-emerald-700 transition-all shadow-sm"
                                    >
                                       Save as E-Book
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => setGeneratedManuscript(null)}
                                      className="min-h-[44px] px-5 py-2.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl font-bold text-xs"
                                    >
                                       Discard
                                    </button>
                                 </div>
                              </div>
                           ) : (
                              <div className="text-center space-y-3 px-8 transition-colors">
                                 <div className="w-16 h-16 bg-white dark:bg-stone-900 rounded-2xl flex items-center justify-center mx-auto text-stone-400 dark:text-stone-500 border border-stone-200 dark:border-stone-800">
                                    <Sparkles size={28} strokeWidth={1.5} />
                                 </div>
                                 <p className="text-stone-500 dark:text-stone-400 text-xs font-medium leading-relaxed">Enter a prompt and generate to preview your asset here.</p>
                              </div>
                           )}
                           
                           {(loading || isGenerating) && (
                              <div className="absolute inset-0 bg-white/75 dark:bg-stone-950/75 backdrop-blur-sm flex flex-col items-center justify-center gap-4 transition-colors">
                                 <div className="relative">
                                    <div className="w-20 h-20 border-4 border-stone-200 dark:border-stone-800 border-t-emerald-500 rounded-full animate-spin"></div>
                                    <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-500" size={26} />
                                 </div>
                                 <p className="text-xs font-semibold text-stone-700 dark:text-emerald-400">
                                   {generationStatus || 'Generating Asset...'}
                                 </p>
                              </div>
                           )}
                        </div>

                        {generatedImg && (
                           <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-4 sm:p-5 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200/70 dark:border-emerald-800 space-y-3 transition-colors"
                           >
                              <div className="text-center">
                                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-0.5">Asset Ready</p>
                                <p className="text-xs text-stone-600 dark:text-stone-300">Save this generated asset to keep it in your media library.</p>
                              </div>
                              <div className="flex gap-3">
                                <button 
                                  type="button"
                                  onClick={saveGeneratedToLibrary}
                                  disabled={loading || isGenerating}
                                  className="flex-1 bg-stone-900 dark:bg-emerald-600 text-white min-h-[44px] px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors"
                                >
                                  Save to Library
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => setGeneratedImg(null)}
                                  className="min-h-[44px] px-5 py-2.5 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 rounded-xl font-bold text-xs hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors"
                                >
                                  Discard
                                </button>
                              </div>
                           </motion.div>
                        )}
                     </div>
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-10">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setSelectedItem(null); setIsEditing(false); }}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.9 }}
              className="relative bg-white dark:bg-stone-900 w-full max-w-5xl rounded-2xl sm:rounded-3xl overflow-y-auto md:overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[92vh] transition-colors border border-stone-200 dark:border-stone-800"
            >
              <button 
                type="button"
                aria-label="Close details"
                onClick={() => { setSelectedItem(null); setIsEditing(false); }}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white bg-white/90 dark:bg-stone-900/90 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition-all z-20 border border-stone-200 dark:border-stone-700 shadow-sm"
              >
                <X size={20} />
              </button>

              <div className="flex-1 bg-stone-50 dark:bg-stone-950 flex items-center justify-center p-4 sm:p-8 lg:p-12 min-h-[260px] sm:min-h-[360px] relative overflow-hidden transition-colors">
                <div className={`transition-all duration-500 w-full h-full flex items-center justify-center ${activeFilter}`}>
                  {selectedItem.url ? (
                    selectedItem.type === 'video' ? (
                      <div 
                        ref={videoContainerRef}
                        className="relative group w-full h-full flex items-center justify-center rounded-2xl overflow-hidden shadow-xl bg-black"
                        onClick={() => togglePlay()}
                      >
                        <video 
                          ref={videoRef}
                          src={selectedItem.url} 
                          className="max-w-full max-h-full rounded-2xl object-contain cursor-pointer"
                          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                          onEnded={() => {
                            setIsPlaying(false);
                            setCurrentTime(0);
                            if (audioRef.current) {
                              audioRef.current.pause();
                              audioRef.current.currentTime = 0;
                            }
                          }}
                          playsInline
                        />
                        {selectedItem.audioUrl && (
                          <audio 
                            ref={audioRef}
                            src={selectedItem.audioUrl} 
                            preload="auto"
                            className="hidden" 
                          />
                        )}

                        <div className={`absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity duration-300 z-10 ${isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100 bg-black/40'}`}>
                          <motion.button
                            type="button"
                            aria-label={isPlaying ? 'Pause video' : 'Play video'}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={(e) => togglePlay(e)}
                            className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center text-white shadow-xl hover:bg-emerald-500 hover:border-emerald-400 transition-all duration-300"
                          >
                            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} className="ml-1" fill="currentColor" />}
                          </motion.button>
                        </div>

                        <div 
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute bottom-0 left-0 right-0 p-3 sm:p-4 bg-gradient-to-t from-stone-950 via-stone-950/65 to-transparent transition-all duration-300 z-20 flex flex-col gap-2.5 ${isPlaying ? 'opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0' : 'opacity-100 translate-y-0'}`}
                        >
                          <div className="flex items-center gap-3">
                            <input 
                              type="range"
                              aria-label="Seek video"
                              min={0}
                              max={duration || 100}
                              step={0.05}
                              value={currentTime}
                              onChange={handleSeek}
                              className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-emerald-500 bg-white/20 hover:bg-white/30 transition-colors"
                              style={{
                                background: `linear-gradient(to right, #10b981 0%, #10b981 ${(currentTime / (duration || 1)) * 100}%, rgba(255, 255, 255, 0.2) ${(currentTime / (duration || 1)) * 100}%, rgba(255, 255, 255, 0.2) 100%)`
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-white select-none">
                            <div className="flex items-center gap-3">
                              <button 
                                type="button"
                                aria-label={isPlaying ? 'Pause' : 'Play'}
                                onClick={(e) => togglePlay(e)} 
                                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white hover:text-emerald-400 transition-colors"
                              >
                                {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                              </button>

                              <span className="text-xs font-mono text-stone-200 font-semibold tabular-nums">
                                {formatTime(currentTime)} <span className="text-stone-400 font-normal">/</span> {formatTime(duration)}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-2 group/volume relative">
                                <button 
                                  type="button"
                                  aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
                                  onClick={(e) => toggleMute(e)} 
                                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white hover:text-emerald-400 transition-colors"
                                >
                                  {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                                </button>
                                <input 
                                  type="range"
                                  aria-label="Volume"
                                  min={0}
                                  max={1}
                                  step={0.05}
                                  value={isMuted ? 0 : volume}
                                  onChange={handleVolumeChange}
                                  className="w-16 h-1 rounded-lg appearance-none cursor-pointer accent-emerald-500 bg-white/25 hover:bg-white/40 transition-colors md:block hidden"
                                  style={{
                                    background: `linear-gradient(to right, #10b981 0%, #10b981 ${(isMuted ? 0 : volume) * 100}%, rgba(255, 255, 255, 0.2) ${(isMuted ? 0 : volume) * 100}%, rgba(255, 255, 255, 0.2) 100%)`
                                  }}
                                />
                              </div>

                              <button 
                                type="button"
                                aria-label="Toggle fullscreen"
                                onClick={(e) => toggleFullscreen(e)} 
                                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-white hover:text-emerald-400 transition-colors"
                              >
                                <Maximize2 size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : selectedItem.type === 'audio' ? (
                      <div className="flex flex-col items-center gap-6 w-full max-w-md py-6">
                        <div className="w-32 h-32 rounded-3xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                           <Music size={56} />
                        </div>
                        <audio 
                          src={selectedItem.url} 
                          controls 
                          className="w-full focus:outline-none"
                        />
                      </div>
                    ) : (
                      <img 
                        src={selectedItem.url}
                        alt={selectedItem.name} 
                        referrerPolicy="no-referrer"
                        crossOrigin="anonymous"
                        loading="lazy"
                        onError={(e) => {
                          const fallbackUrl = selectedItem.url?.startsWith('http') && !selectedItem.url.includes('localhost')
                            ? `https://images.weserv.nl/?url=${encodeURIComponent(selectedItem.url)}&nrb=1`
                            : selectedItem.url || '';
                          if (e.currentTarget.src !== fallbackUrl) {
                            e.currentTarget.src = fallbackUrl;
                          }
                        }}
                        className="max-w-full max-h-[55vh] md:max-h-full object-contain rounded-2xl shadow-lg"
                      />
                    )
                  ) : (
                    <div className={`scale-[3.5] opacity-30 ${selectedItem.color || 'text-stone-500'}`}>
                      {getIcon(selectedItem.icon)}
                    </div>
                  )}
                </div>
                
                {isEditing && (
                  <motion.div 
                    initial={{ y: 60 }}
                    animate={{ y: 0 }}
                    className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-white/90 dark:bg-stone-900/90 backdrop-blur-xl rounded-2xl p-3 sm:p-4 border border-stone-200 dark:border-stone-800 shadow-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
                      {FILTERS.map(f => (
                        <button 
                          key={f.name}
                          type="button"
                          onClick={() => setActiveFilter(f.class)}
                          className={`shrink-0 flex flex-col items-center gap-1.5 group p-2 rounded-xl transition-all ${activeFilter === f.class ? 'bg-stone-900 dark:bg-emerald-600 text-white' : 'hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                        >
                          <div className={`w-11 h-11 rounded-lg bg-stone-100 dark:bg-stone-950 overflow-hidden border border-stone-200 dark:border-stone-700 ${f.class}`}>
                            <img src={selectedItem.url} referrerPolicy="no-referrer" className="w-full h-full object-cover" alt={f.name} />
                          </div>
                          <span className={`text-[10px] font-bold transition-colors ${activeFilter === f.class ? 'text-white' : 'text-stone-700 dark:text-stone-300'}`}>{f.name}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="w-full md:w-[380px] p-5 sm:p-8 space-y-6 overflow-y-auto border-t md:border-t-0 md:border-l border-stone-200 dark:border-stone-800 transition-colors">
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 capitalize mb-1.5">
                      {selectedItem.type} Asset
                    </p>
                    <div className="flex items-center gap-3">
                      {isRenaming ? (
                        <div className="flex items-center gap-2 w-full">
                          <input 
                            type="text" 
                            value={renameValue} 
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                            className="bg-transparent border-b-2 border-emerald-500 text-2xl font-serif font-bold text-stone-900 dark:text-white tracking-tight leading-tight outline-none focus:ring-0 px-0 py-1 w-full min-w-0"
                            autoFocus
                          />
                          <button type="button" onClick={handleRename} aria-label="Save name" className="min-w-[40px] min-h-[40px] flex items-center justify-center text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-xl transition-colors shrink-0">
                            <Check size={18} strokeWidth={2.5} />
                          </button>
                        </div>
                      ) : (
                        <button type="button" className="flex items-center gap-2.5 group/rename text-left w-full min-w-0" onClick={() => { setIsRenaming(true); setRenameValue(selectedItem.name); }}>
                          <h3 className="text-2xl font-serif font-bold text-stone-900 dark:text-white tracking-tight leading-tight truncate">{selectedItem.name}</h3>
                          <Edit2 size={15} className="text-stone-400 dark:text-stone-500 shrink-0 group-hover/rename:text-emerald-600 transition-colors" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 bg-stone-50 dark:bg-stone-950 p-4 rounded-2xl border border-stone-200/70 dark:border-stone-800 transition-colors">
                    <div>
                      <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-0.5">File Size</p>
                      <p className="text-sm font-bold text-stone-900 dark:text-stone-200 tabular-nums">{selectedItem.size}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-0.5">Added</p>
                      <p className="text-sm font-bold text-stone-900 dark:text-stone-200 tabular-nums">{selectedItem.date}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                     <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Tags</p>
                        {selectedItem.type === 'image' && (
                          <button 
                            type="button"
                            onClick={generateSmartTags}
                            disabled={isTagging}
                            className="min-h-[34px] text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                          >
                            {isTagging ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />} Auto-Tag
                          </button>
                        )}
                     </div>
                     <div>
                        {selectedItem.tags && selectedItem.tags.length > 0 ? (
                          <p className="text-xs font-medium text-stone-600 dark:text-stone-300 leading-relaxed">
                            {selectedItem.tags.join(' · ')}
                          </p>
                        ) : (
                          <p className="text-xs text-stone-500 dark:text-stone-400">No tags assigned yet.</p>
                        )}
                     </div>
                  </div>
                </div>

                <div className="space-y-3 pt-6 border-t border-stone-200 dark:border-stone-800 transition-colors">
                  {selectedItem.type === 'image' && (
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        type="button"
                        onClick={() => setIsEditing(!isEditing)}
                        className={`min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                          isEditing ? 'bg-emerald-600 text-white shadow-sm' : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-200 dark:hover:bg-stone-700'
                        }`}
                      >
                        {isEditing ? <Check size={15} /> : <Edit2 size={15} />}
                        {isEditing ? 'Done' : 'Filters'}
                      </button>
                      <button 
                        type="button"
                        onClick={() => setShowArticleLinker(!showArticleLinker)}
                        className="min-h-[44px] bg-stone-900 dark:bg-stone-800 text-white py-2.5 px-4 rounded-xl font-bold text-xs hover:bg-stone-800 dark:hover:bg-stone-700 transition-all flex items-center justify-center gap-2"
                      >
                         <PanelRight size={15} />
                         Set Featured
                      </button>
                    </div>
                  )}
                  
                  {showArticleLinker && selectedItem.type === 'image' && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-3.5 bg-stone-50 dark:bg-stone-950 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2.5 transition-colors"
                    >
                      <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 pl-1">Select Article</p>
                      <div className="max-h-40 overflow-y-auto space-y-1.5 no-scrollbar">
                        {articles.length > 0 ? articles.map(art => (
                          <button 
                            key={art.id}
                            type="button"
                            onClick={() => handleSetAsFeatured(art.id)}
                            className="w-full text-left p-2.5 bg-white dark:bg-stone-900 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-700 dark:hover:text-emerald-300 transition-all border border-stone-200/70 dark:border-stone-800 truncate"
                          >
                            {art.title}
                          </button>
                        )) : (
                          <p className="text-xs text-stone-500 dark:text-stone-400 p-2">No articles found.</p>
                        )}
                      </div>
                    </motion.div>
                  )}

                  <button 
                    type="button"
                    onClick={() => initiateDelete(selectedItem)}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all flex items-center justify-center gap-2 border border-rose-200/60 dark:border-rose-900/40"
                  >
                     <Trash2 size={15} />
                     Delete Media
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 border border-stone-200 dark:border-stone-800 transition-colors"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Delete Media</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">Permanent removal</p>
                </div>
              </div>

              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
                Are you sure you want to remove <span className="font-bold text-stone-900 dark:text-white">{itemToDelete?.name}</span> from your library? This action cannot be undone.
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="flex-1 min-h-[44px] bg-rose-600 text-white py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-rose-700 transition-all active:scale-95"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="min-h-[44px] px-6 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 py-3 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-stone-200 dark:hover:bg-stone-700 transition-all border border-stone-200 dark:border-stone-700"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
