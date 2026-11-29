/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import React from 'react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { notificationService } from '../services/notificationService';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Sparkles, 
  Save, 
  Trash2, 
  Eye, 
  Globe, 
  Image as ImageIcon,
  Type,
  Wand2,
  ArrowLeft,
  X,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  Eraser,
  Undo,
  Redo,
  Strikethrough,
  Minus,
  FileText,
  PanelRight,
  Loader2,
  Video,
  Music,
  Link2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactQuill from 'react-quill-new';
import { geminiService } from '../services/geminiService';
import { marked } from 'marked';

const AI_TONES = [
  { id: 'professional', label: 'Professional' },
  { id: 'conversational', label: 'Conversational' },
  { id: 'technical', label: 'Technical' },
  { id: 'inspirational', label: 'Inspirational' },
  { id: 'bold', label: 'Bold' },
  { id: 'minimalist', label: 'Minimalist' },
];

export default function ContentEditor() {
  const { profile, user } = useAuth();
  const { toast } = useNotifications();
  const isAdminOrEditor = profile?.role === 'admin' || profile?.role === 'editor' || profile?.role === 'author';
  
  const [posts, setPosts] = useState<any[]>([]);
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [createError, setCreateError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [gallery, setGallery] = useState<any[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [showMediaInsertModal, setShowMediaInsertModal] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<'content' | 'featured'>('content');
  const [externalImageUrl, setExternalImageUrl] = useState('');
  const [activeFormats, setActiveFormats] = useState<any>({});
  const quillRef = React.useRef<ReactQuill>(null);
  const saveHandlerRef = React.useRef<() => void>(() => {});
  const createPostHandlerRef = React.useRef<() => void>(() => {});

  // Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState('draft');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [featuredImage, setFeaturedImage] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  // Auto-save state
  const [lastSavedData, setLastSavedData] = useState<string>('');
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  
  const [searchQuery, setSearchQuery] = useState('');
  const filteredPosts = useMemo(
    () => posts.filter((post) => post.title?.toLowerCase().includes(searchQuery.trim().toLowerCase())),
    [posts, searchQuery]
  );
  const { wordCount, readTimeMins } = useMemo(() => {
    const plain = (content || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim();
    const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
    return { wordCount: words, readTimeMins: Math.max(1, Math.ceil(words / 200)) };
  }, [content]);
  const [lastSavedTime, setLastSavedTime] = useState<Date | null>(null);

  // Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [postToDelete, setPostToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const savedSelectionRef = React.useRef<any>(null);

  // Update refs to latest handlers to avoid stale closures in event listener
  useEffect(() => {
    saveHandlerRef.current = () => handleSave();
    createPostHandlerRef.current = () => handleCreatePost();
  });

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const isMod = e.ctrlKey || e.metaKey;
      
      // Ctrl/Cmd + S to Save
      if (isMod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveHandlerRef.current();
      }
      
      // Ctrl/Cmd + N to Create New Post
      if (isMod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        createPostHandlerRef.current();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const fetchPosts = async () => {
    try {
      const data = await api.posts.list();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch posts:', err);
    }
  };

  const fetchMedia = async () => {
    try {
      const data = await api.media.list();
      setGallery(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch media:', err);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchMedia();
    const interval = setInterval(() => {
      if (!document.hidden) fetchPosts();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleCreatePost = async () => {
    const activeUser = user || profile;
    if (!activeUser) {
      setCreateError('Your session could not be found. Sign in again to create an article.');
      return;
    }

    setCreateError('');
    setLoading(true);
    try {
      const newPost = {
        title: 'Untitled Article',
        slug: `untitled-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        content: '',
        status: 'draft',
        authorId: activeUser.uid || activeUser._id || activeUser.id,
        category: '',
        excerpt: '',
        tags: [],
        featuredImage: '',
        seoTitle: '',
        seoDescription: '',
        views: 0,
        secondsSpent: 0
      };
      const response = await api.posts.create(newPost);
      const createdPost = response?.post ?? response?.article ?? response?.data?.post ?? response?.data?.article ?? response?.data ?? response;
      const postId = createdPost?._id || createdPost?.id;

      if (!createdPost || typeof createdPost !== 'object' || !postId) {
        throw new Error('The article was created, but its ID was not returned. Refresh the list and try opening the draft again.');
      }

      const editorPost = { ...newPost, ...createdPost, _id: String(postId), id: String(postId) };
      setPosts((currentPosts) => [
        editorPost,
        ...currentPosts.filter((post) => String(post._id || post.id) !== String(postId)),
      ]);
      handleSelectPost(editorPost);
      setIsEditing(true);
      void fetchPosts();
    } catch (err) {
      console.error('Failed to create post:', err);
      setCreateError('Could not create the article. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = (postId: string) => {
    setPostToDelete(postId);
    setShowDeleteModal(true);
  };

  const confirmDeletePost = async () => {
    if (!postToDelete) return;
    setIsDeleting(true);
    try {
      await api.posts.delete(postToDelete);
      fetchPosts();
      if ((selectedPost?._id === postToDelete) || (selectedPost?.id === postToDelete)) {
        setIsEditing(false);
        setSelectedPost(null);
        setTitle('');
        setContent('');
        setSlug('');
      }
      setShowDeleteModal(false);
      setPostToDelete(null);
    } catch (error) {
      console.error('Delete failed:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmPurge = () => {
    setTitle('');
    setContent('');
    setCategory('');
    setTags([]);
    setExcerpt('');
    setFeaturedImage('');
    setSlug('');
    setSeoTitle('');
    setSeoDescription('');
    if (quillRef.current) {
      quillRef.current.getEditor().setContents([]);
    }
    setShowPurgeModal(false);
  };

  const confirmAddTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newTagInput.trim()) {
      const trimmedTag = newTagInput.trim();
      if (!tags.includes(trimmedTag)) {
        setTags(prev => [...prev, trimmedTag]);
      }
    }
    setShowTagModal(false);
    setNewTagInput('');
  };

  const handleSelectPost = (post: any) => {
    setSelectedPost(post);
    setTitle(post.title || '');
    setContent(post.content || '');
    setSlug(post.slug || '');
    setStatus(post.status || 'draft');
    setCategory(post.category || '');
    setTags(post.tags || []);
    setFeaturedImage(post.featuredImage || '');
    setExcerpt(post.excerpt || '');
    setSeoTitle(post.seoTitle || '');
    setSeoDescription(post.seoDescription || '');
    setIsEditing(true);
    setShowPublishConfirm(false);
    setAutoSaveStatus('idle');
    setLastSavedData(JSON.stringify({ 
      title: post.title || '', 
      content: post.content || '', 
      slug: post.slug || '', 
      status: post.status || 'draft', 
      category: post.category || '', 
      featuredImage: post.featuredImage || '', 
      excerpt: post.excerpt || '', 
      seoTitle: post.seoTitle || '', 
      seoDescription: post.seoDescription || '' 
    }));
    
    // Clear active formats on new post selection
    setActiveFormats({});
  };

  const handleSave = async (forcePublish = false) => {
    if (!selectedPost) return;

    const actualId = selectedPost._id || selectedPost.id;

    if (status === 'published' && !forcePublish && selectedPost.status !== 'published') {
      setShowPublishConfirm(true);
      return;
    }

    setLoading(true);
    try {
      const isNewlyPublished = status === 'published' && selectedPost.status !== 'published';
      
      const updatedPost = await api.posts.update(actualId, {
        title,
        content,
        slug: slug || title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
        status,
        category,
        tags,
        featuredImage,
        excerpt,
        seoTitle,
        seoDescription,
      });

      if (isNewlyPublished && user) {
        await notificationService.createNotification({
          userId: selectedPost.authorId,
          title: 'Article Published!',
          message: `Your article "${title}" is now live on the site.`,
          type: 'publication',
          link: `/content`
        });

        // Notify admins
        await notificationService.notifyAdmins({
          title: 'New Publication',
          message: `${profile?.displayName || user.email} just published "${title}".`,
          type: 'publication',
          link: `/content`
        });
      }

      setLastSavedData(JSON.stringify({ title, content, slug, status, category, tags, featuredImage, excerpt, seoTitle, seoDescription }));
      setLastSavedTime(new Date());
      setAutoSaveStatus('saved');
      fetchPosts();
    } catch (error) {
      console.error('Save failed:', error);
      setAutoSaveStatus('error');
    } finally {
      setLoading(false);
      setShowPublishConfirm(false);
    }
  };

  // Auto-save Effect
  useEffect(() => {
    if (!selectedPost || !isEditing) return;

    const currentData = JSON.stringify({ title, content, slug, status, category, tags, featuredImage, excerpt, seoTitle, seoDescription });
    
    if (!lastSavedData) {
      setLastSavedData(currentData);
      return;
    }

    if (currentData === lastSavedData) return;

    const timer = setTimeout(async () => {
      setAutoSaveStatus('saving');
      try {
        const actualId = selectedPost._id || selectedPost.id;
        await api.posts.update(actualId, {
          title,
          content,
          slug: slug || title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
          status,
          category,
          tags,
          featuredImage,
          excerpt,
          seoTitle,
          seoDescription,
        });
        setLastSavedData(currentData);
        setLastSavedTime(new Date());
        setAutoSaveStatus('saved');
      } catch (err) {
        console.error('Auto-save failed:', err);
        setAutoSaveStatus('error');
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [title, content, slug, status, category, featuredImage, excerpt, seoTitle, seoDescription, selectedPost, lastSavedData, isEditing]);

  const handleGenerateAI = async () => {
    if (!title.trim()) {
      toast('Title required', 'Enter an article title first so AI can draft from it.', 'warning');
      return;
    }
    setAiLoading(true);
    try {
      const prompt = `
        Title: "${title}"
        Tone: ${aiTone}
        Target Audience: ${aiAudience}
        ${aiExtraContext ? `Context: ${aiExtraContext}` : ''}
        
        Write a comprehensive, professional blog post in HTML format. 
        Include:
        - A compelling introduction
        - Well-structured sections with clear <h2> and <h3> subheadings
        - Engaging, authoritative content tailored for the ${aiAudience} audience
        - A powerful conclusion with advice or next steps
        - Ensure rhythmic sentence variety and high readability
        - DO NOT include <html>, <body> or <head> tags. Just the content.
      `.trim();

      const systemInstruction = `You are a world-class content strategist and professional copywriter with expertise in ${aiTone} delivery. Your goal is to create impactful, SEO-optimized blog content that deeply resonates with a ${aiAudience} audience. Use professional HTML tags for formatting.`;

      const generated = await geminiService.generateContent(prompt, systemInstruction);
      const htmlContent = await marked.parse(generated);
      
      setContent(htmlContent);
      setShowAiGeneratorModal(false);
      toast('Content Generated', 'AI has finished drafting your article.', 'success');
      notificationService.createNotification({
        userId: user?.uid || '',
        title: 'Content Generated',
        message: 'AI has finished crafting your article.',
        type: 'system'
      });
    } catch (err: any) {
      console.error('AI Generation Error:', err);
      if (err.message?.includes('429') || err.message?.toLowerCase().includes('quota')) {
        notificationService.createNotification({
          userId: user?.uid || '',
          title: 'AI Quota Exhausted',
          message: 'Your AI provider has reached its usage limit (429). Please wait for the quota to reset.',
          type: 'error'
        });
        toast('AI Quota Exhausted', 'Your current plan has reached its usage limits. Please try again later.', 'warning');
      } else {
        toast('AI Generation Failed', err.message || 'Unable to generate content right now.', 'error');
      }
    }
    setAiLoading(false);
  };

  const handleRewriteSection = async (forcedTone?: string) => {
    if (!quillRef.current) return;
    const quill = quillRef.current.getEditor();
    const range = quill.getSelection();

    if (!range || range.length === 0) {
      toast('Select text first', 'Highlight the text section you want AI to rewrite.', 'info');
      return;
    }

    const selectedText = quill.getText(range.index, range.length);

    if (!selectedText || selectedText.trim().length < 5) {
      toast('Selection too short', 'Please select at least a few words to rewrite.', 'info');
      return;
    }

    setAiLoading(true);
    try {
      const toneToUse = forcedTone || aiTone;
      const rewritten = await geminiService.rewriteText(selectedText, toneToUse);
      const htmlRewritten = await marked.parse(rewritten);
      
      quill.deleteText(range.index, range.length);
      quill.clipboard.dangerouslyPasteHTML(range.index, htmlRewritten);
      
      setContent(quill.root.innerHTML);
      
      setTimeout(() => {
        quill.setSelection(range.index, rewritten.length);
      }, 50);

      toast('Section Rewritten', 'Selected text has been updated.', 'success');
      notificationService.createNotification({
        userId: user?.uid || '',
        title: 'Content Rewritten',
        message: 'AI has successfully polished the selected section.',
        type: 'system'
      });
    } catch (err: any) {
      console.error('Rewrite Error:', err);
      toast('Rewrite Failed', err.message || 'AI service error', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (!content.trim()) {
      toast('Content required', 'Write some article content before generating a summary.', 'info');
      return;
    }
    setAiLoading(true);
    try {
      const summary = await geminiService.summarizeContent(content);
      setExcerpt(summary);
      toast('Summary Ready', 'Article summary updated in the sidebar.', 'success');
    } catch (err: any) {
      console.error('Summarization Error:', err);
      if (err.message?.includes('429') || err.message?.toLowerCase().includes('quota')) {
        toast('AI Quota Exhausted', 'Could not summarize at this time.', 'warning');
      } else {
        toast('Summarization Failed', 'Please try again in a moment.', 'error');
      }
    }
    setAiLoading(false);
  };

  const handleSEO = async () => {
    if (!content.trim()) {
      toast('Content required', 'Write some article content before optimizing SEO tags.', 'info');
      return;
    }
    setAiLoading(true);
    try {
      const seoJson = await geminiService.optimizeSEO(title, content);
      
      try {
        const cleanJson = seoJson.replace(/```json|```/g, '').trim();
        const seoData = JSON.parse(cleanJson);
        setSeoTitle(seoData.metaTitle || seoData.title || '');
        setSeoDescription(seoData.metaDescription || seoData.description || '');
        toast('SEO Updated', 'Meta title and description populated.', 'success');
      } catch (parseErr) {
        console.error('Failed to parse SEO JSON:', parseErr, seoJson);
        setSeoDescription(String(seoJson).slice(0, 160));
        toast('SEO Suggestion Applied', 'Inserted generated suggestion into Meta Description.', 'info');
      }
    } catch (err: any) {
      console.error('SEO Error:', err);
      if (err.message?.includes('429') || err.message?.toLowerCase().includes('quota')) {
        toast('AI Quota Exhausted', 'SEO optimization unavailable right now.', 'warning');
      } else {
        toast('SEO Optimization Failed', 'Unable to generate SEO metadata right now.', 'error');
      }
    }
    setAiLoading(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;

    setLoading(true);
    setUploadProgress(10);
    
    const filesArray = Array.from(files);

    for (const file of filesArray) {
      try {
        await api.media.upload(file);
      } catch (err) {
        console.error(`Failed to upload ${file.name}:`, err);
        toast('Upload Failed', `Could not upload ${file.name}.`, 'error');
      }
    }

    setLoading(false);
    setUploadProgress(null);
    e.target.value = '';
    fetchMedia();
  };

  const [imagePrompt, setImagePrompt] = useState('');
  const [showImagePrompt, setShowImagePrompt] = useState(false);
  const [imageStyle, setImageStyle] = useState('minimalist');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

   // Detailed AI Content State
  const [showDotsMenu, setShowDotsMenu] = useState(false);
  const [showAiGeneratorModal, setShowAiGeneratorModal] = useState(false);
  const [showToneDropdown, setShowToneDropdown] = useState(false);
  const [aiTone, setAiTone] = useState('professional');
  const [aiAudience, setAiAudience] = useState('general');
  const [aiExtraContext, setAiExtraContext] = useState('');

  const stylePresets = [
    { id: 'minimalist', label: 'Minimalist', color: 'bg-stone-100' },
    { id: 'cinematic', label: 'Cinematic', color: 'bg-slate-800' },
    { id: 'abstract', label: 'Abstract', color: 'bg-indigo-100' },
    { id: 'digital-art', label: 'Digital Art', color: 'bg-emerald-500/20' },
    { id: 'nature', label: 'Nature', color: 'bg-green-100' },
  ];

  const handleAiImageGen = async () => {
    if (!imagePrompt || !user) return;
    setAiLoading(true);
    setGeneratedImage(null);
    try {
      const fullPrompt = `${imagePrompt}, ${imageStyle} style, high quality, professional lighting, artisan aesthetic`;
      const base64Image = await geminiService.generateImage(fullPrompt);
      setGeneratedImage(base64Image);
      
      let finalUrl = base64Image;
      if (base64Image.startsWith('data:')) {
        const res = await fetch(base64Image);
        const blob = await res.blob();
        const file = new File([blob], `ai-gen-${Date.now()}.png`, { type: 'image/png' });
        const uploadedMedia = await api.media.upload(file);
        finalUrl = uploadedMedia.url;
      }
      
      if (selectedPost) {
        setFeaturedImage(finalUrl);
      }

      if (quillRef.current) {
        const quill = quillRef.current.getEditor();
        const range = quill.getSelection(true) || { index: quill.getLength() };
        quill.insertEmbed(range.index, 'image', finalUrl);
        quill.setSelection(range.index + 1, 0);
      }
      
      fetchMedia();
    } catch (err: any) {
      console.error('Image Gen Error:', err);
      if (err.message?.includes('429') || err.message?.toLowerCase().includes('quota')) {
        toast('AI Quota Exhausted', 'Image generation is currently unavailable.', 'warning');
      } else {
        toast('Image Generation Failed', 'Could not generate image. Please try again.', 'error');
      }
    }
    setAiLoading(false);
  };

  const confirmInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = linkUrlInput.trim();
    if (!cleaned || !quillRef.current) {
      setShowLinkModal(false);
      return;
    }
    const safeUrl = /^https?:\/\//i.test(cleaned) || cleaned.startsWith('/') ? cleaned : `https://${cleaned}`;
    const quill = quillRef.current.getEditor();
    const range = savedSelectionRef.current;
    if (range) {
      quill.setSelection(range.index, range.length);
      if (range.length === 0) {
        quill.insertText(range.index, safeUrl, 'link', safeUrl);
      } else {
        quill.format('link', safeUrl);
      }
    } else {
      const len = quill.getLength();
      quill.insertText(Math.max(0, len - 1), safeUrl, 'link', safeUrl);
    }
    setShowLinkModal(false);
    setLinkUrlInput('https://');
  };

  const insertFormatting = (format: string, value: any = true) => {
    if (!quillRef.current) return;
    const quill = quillRef.current.getEditor();
    
    if (format === 'link') {
      savedSelectionRef.current = quill.getSelection(true);
      setLinkUrlInput('https://');
      setShowLinkModal(true);
      return;
    }

    if (format === 'clean') {
      quill.removeFormat(quill.getSelection()?.index || 0, quill.getSelection()?.length || 0);
      return;
    }

    if (format === 'undo') {
      quill.history.undo();
      return;
    }

    if (format === 'redo') {
      quill.history.redo();
      return;
    }

    const currentFormat = quill.getFormat();
    
    if (format.startsWith('header')) {
      const level = parseInt(format.split('-')[1]);
      quill.format('header', currentFormat.header === level ? false : level);
    } else if (format === 'list') {
      quill.format('list', currentFormat.list === value ? false : value);
    } else if (format === 'blockquote') {
      quill.format('blockquote', !currentFormat.blockquote);
    } else if (format === 'code-block') {
      quill.format('code-block', !currentFormat['code-block']);
    } else {
      quill.format(format, !currentFormat[format]);
    }
  };

  return (
    <div className="h-full flex flex-col lg:flex-row gap-8 pb-12">
      {/* Delete Post Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 border border-stone-200 dark:border-stone-800"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Delete Article</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Permanent deletion</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  Are you sure you want to delete this article? This action permanently removes the draft and cannot be undone.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmDeletePost}
                  disabled={isDeleting}
                  className="flex-1 bg-rose-600 text-white py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-rose-700 transition-colors disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 size={18} className="animate-spin mx-auto" /> : 'Delete Article'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clear Editor Modal */}
      <AnimatePresence>
        {showPurgeModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPurgeModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 border border-stone-200 dark:border-stone-800"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <Eraser size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Clear Editor</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Reset current fields</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  Are you sure you want to clear the editor? Any unsaved title, metadata, and body content will be lost.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmPurge}
                  className="flex-1 bg-rose-600 text-white py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-rose-700 transition-colors"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setShowPurgeModal(false)}
                  className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Insert Link Modal */}
      <AnimatePresence>
        {showLinkModal && (
          <div className="fixed inset-0 z-[65] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="insert-link-title">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLinkModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-3xl shadow-2xl overflow-hidden p-7 border border-stone-200 dark:border-stone-800"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Link2 size={20} />
                  </div>
                  <div>
                    <h3 id="insert-link-title" className="text-lg font-serif font-bold text-stone-900 dark:text-white">Insert Link</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">Attach a URL to your selected text</p>
                  </div>
                </div>
                <button type="button" onClick={() => setShowLinkModal(false)} aria-label="Close link dialog" className="p-2 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800">
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={confirmInsertLink} className="space-y-4">
                <input
                  autoFocus
                  type="url"
                  value={linkUrlInput}
                  onChange={(e) => setLinkUrlInput(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
                <div className="flex gap-3">
                  <button type="submit" className="flex-1 bg-stone-900 dark:bg-emerald-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors">
                    Apply Link
                  </button>
                  <button type="button" onClick={() => setShowLinkModal(false)} className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 py-3 rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors">
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Tag Modal */}
      <AnimatePresence>
        {showTagModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowTagModal(false)}
              className="absolute inset-0 bg-stone-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="relative w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden p-6 sm:p-7 border border-stone-200 dark:border-stone-800"
            >
              <div className="flex items-center gap-4 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Plus size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-white">Add Tag</h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">Categorize and organize this article</p>
                </div>
              </div>

              <form onSubmit={confirmAddTag} className="space-y-4 mb-6">
                <input
                  autoFocus
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  placeholder="e.g. Featured, Tutorial, Release Notes..."
                  className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors text-stone-900 dark:text-white font-medium"
                />
              </form>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={confirmAddTag}
                  disabled={!newTagInput.trim()}
                  className="flex-1 bg-blue-600 text-white py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  Add Tag
                </button>
                <button
                  type="button"
                  onClick={() => setShowTagModal(false)}
                  className="px-5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 py-3 min-h-[44px] rounded-xl font-semibold text-sm hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Generator Modal */}
      <AnimatePresence>
        {showAiGeneratorModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="bg-white dark:bg-stone-900 w-full max-w-xl rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-stone-200 dark:border-stone-800"
            >
              <div className="p-5 sm:p-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                    <Wand2 size={18} />
                  </div>
                  <div>
                    <h3 className="font-serif font-bold text-stone-900 dark:text-white text-lg">AI Draft Generator</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">Generate a structured draft from your article title</p>
                  </div>
                </div>
                <button 
                  type="button"
                  aria-label="Close AI draft generator"
                  onClick={() => setShowAiGeneratorModal(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 sm:p-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Voice &amp; Tone</label>
                    <select 
                      value={aiTone}
                      onChange={(e) => setAiTone(e.target.value)}
                      className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      {AI_TONES.map(tone => (
                        <option key={tone.id} value={tone.id}>{tone.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Target Audience</label>
                    <select 
                      value={aiAudience}
                      onChange={(e) => setAiAudience(e.target.value)}
                      className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl px-3.5 py-2.5 text-sm text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="general">General Public</option>
                      <option value="experts">Industry Experts</option>
                      <option value="beginners">Beginners</option>
                      <option value="executives">Decision Makers</option>
                      <option value="creatives">Creatives / Designers</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-1.5 block">Additional Notes (Optional)</label>
                  <textarea 
                    value={aiExtraContext}
                    onChange={(e) => setAiExtraContext(e.target.value)}
                    placeholder="Key points to cover, examples, or background details..."
                    className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl p-3.5 text-sm text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 min-h-[110px] resize-none"
                  />
                </div>

                <div className="pt-1">
                  <button 
                    type="button"
                    onClick={handleGenerateAI}
                    disabled={aiLoading}
                    className="w-full bg-stone-900 dark:bg-emerald-600 text-white py-3.5 min-h-[44px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors disabled:opacity-50"
                  >
                    {aiLoading ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Generating draft...
                      </>
                    ) : (
                      <>
                        <Sparkles size={17} />
                        Generate Draft
                      </>
                    )}
                  </button>
                  <p className="text-center mt-3 text-xs text-stone-500 dark:text-stone-400">
                    Uses your title &ldquo;{title || 'Untitled'}&rdquo; as the starting topic.
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {isPreviewOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-stone-900/50 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="bg-white dark:bg-stone-900 w-full max-w-4xl h-full max-h-[90vh] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-stone-200 dark:border-stone-800"
            >
              <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-stone-50/70 dark:bg-stone-900">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                    <Eye size={16} />
                  </div>
                  <h3 className="font-serif font-bold text-stone-900 dark:text-white">Article Preview</h3>
                </div>
                <button 
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setIsPreviewOpen(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                {featuredImage && (
                  <div className="w-full aspect-[21/9] overflow-hidden">
                    <img src={featuredImage} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </div>
                )}
                
                <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10 md:py-16 font-sans">
                  <div className="mb-10">
                    {category && (
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-3">
                        {category}
                      </p>
                    )}
                    <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-stone-900 dark:text-white leading-tight mb-5 text-balance">
                      {title || 'Untitled Post'}
                    </h1>
                    <div className="flex items-center gap-2.5 text-stone-500 dark:text-stone-400 text-sm flex-wrap">
                       <div className="w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 overflow-hidden shrink-0">
                         {(profile?.avatarUrl || profile?.photoURL) ? <img src={profile.avatarUrl || profile.photoURL} alt={profile?.displayName || 'Author'} referrerPolicy="no-referrer" className="w-full h-full object-cover" /> : null}
                       </div>
                       <span className="font-medium text-stone-700 dark:text-stone-300">By {profile?.displayName || user?.email?.split('@')[0] || 'Writer'}</span>
                       <span aria-hidden="true">·</span>
                       <span className="tabular-nums">{new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  </div>

                  <div className="prose prose-stone prose-lg dark:prose-invert max-w-none prose-headings:font-serif prose-headings:font-bold prose-p:text-stone-600 dark:prose-p:text-stone-300 prose-p:leading-relaxed prose-img:rounded-2xl">
                    <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: content }} />
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Posts List */}
      <div className={`${isEditing ? 'hidden lg:flex' : 'flex'} w-full lg:w-80 bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm flex-col overflow-hidden max-h-[400px] lg:max-h-none transition-colors`}>
        <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
          <h2 className="font-serif font-bold text-stone-900 dark:text-white">Articles</h2>
          <button 
            type="button"
            onClick={handleCreatePost}
            disabled={loading}
            aria-label="Create a new article"
            aria-busy={loading}
            className="p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            title="Create a new article (Ctrl+N)"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
          </button>
        </div>
        {createError && <p role="alert" className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">{createError}</p>}
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-stone-400 dark:text-stone-600" size={16} />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts..." 
              className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-100 dark:border-stone-800 rounded-xl pl-10 py-2 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto divide-y divide-stone-50 dark:divide-stone-800">
          {filteredPosts.length === 0 ? (
            <div className="flex min-h-48 h-full flex-col items-center justify-center px-5 py-10 text-center">
              <FileText aria-hidden="true" size={30} className="mb-3 text-stone-400 dark:text-stone-500" />
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">{searchQuery.trim() ? 'No matching articles' : 'No articles yet'}</p>
              <p className="mt-1 max-w-56 text-xs leading-relaxed text-stone-600 dark:text-stone-400">{searchQuery.trim() ? 'Try another title search.' : 'Create a draft to open the editor and start writing.'}</p>
              {!searchQuery.trim() && (
                <button type="button" onClick={handleCreatePost} disabled={loading} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  Create first article
                </button>
              )}
            </div>
          ) : filteredPosts.map((post) => {
              const isSelected = (selectedPost?._id && selectedPost._id === post._id) || (selectedPost?.id && selectedPost.id === post.id);
              return (
              <div
                key={post._id || post.id}
                onClick={() => handleSelectPost(post)}
                className={`p-4 cursor-pointer transition-colors group/item ${isSelected ? 'bg-emerald-50/80 dark:bg-emerald-950/30 ring-1 ring-inset ring-emerald-500/30' : 'hover:bg-stone-50 dark:hover:bg-stone-800/60'}`}
              >
                <div className="flex justify-between items-start gap-2">
                  <h3 className="text-sm font-bold text-stone-900 dark:text-white line-clamp-1 mb-1 flex-1">{post.title}</h3>
                  <button
                    type="button"
                    aria-label={`Delete ${post.title || 'article'}`}
                    onClick={(e) => { e.stopPropagation(); handleDeletePost(post._id || post.id); }}
                    className="p-1.5 text-stone-400 dark:text-stone-500 hover:text-rose-500 opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 transition-all rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20"
                    title="Delete Post"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${post.status === 'published' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400'}`}>
                    {post.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-[11px] text-stone-400 dark:text-stone-500 tabular-nums">
                    {post.updatedAt || post.createdAt ? new Date(post.updatedAt || post.createdAt).toLocaleDateString() : 'Just now'}
                  </span>
                </div>
              </div>
              );
          })}
        </div>
      </div>

      {/* Editor Area */}
      <div className={`${!isEditing ? 'hidden lg:flex' : 'flex'} flex-1 flex flex-col gap-6`}>
        <AnimatePresence>
          {isEditing ? (
            <motion.div 
              key="editor"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col gap-6"
            >
              {/* Back button for mobile */}
              <button 
                type="button"
                onClick={() => setIsEditing(false)}
                className="lg:hidden inline-flex items-center gap-2 text-stone-600 dark:text-stone-300 text-sm font-semibold min-h-[40px] self-start"
              >
                <ArrowLeft size={16} /> Back to Articles
              </button>

              <div className="bg-white dark:bg-stone-900 p-4 md:p-5 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                   <div className="p-2.5 bg-stone-100 dark:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400 shrink-0">
                      <FileText size={20} />
                   </div>
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                     <div className="flex-1 min-w-0">
                        <input 
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className="text-lg md:text-xl font-serif font-bold text-stone-900 dark:text-white focus:outline-none bg-transparent placeholder:text-stone-400 dark:placeholder:text-stone-600 w-full" 
                          placeholder="Article Title"
                        />
                        <input 
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="text-xs font-semibold text-stone-500 dark:text-stone-400 focus:outline-none bg-transparent placeholder:text-stone-400 dark:placeholder:text-stone-600 w-full" 
                          placeholder="Category (e.g. Design, Guide)"
                        />
                        {tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {tags.map((tag, idx) => (
                              <span key={idx} className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded-md">
                                #{tag}
                                <button 
                                  type="button"
                                  aria-label={`Remove ${tag} tag`}
                                  onClick={() => setTags(prev => prev.filter((_, i) => i !== idx))}
                                  className="text-stone-400 dark:text-stone-500 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                     </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isAdminOrEditor && (
                        <button 
                          type="button"
                          onClick={() => setShowAiGeneratorModal(true)}
                          disabled={aiLoading}
                          aria-label="Generate article draft with AI"
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-50"
                          title="AI Draft Generator"
                        >
                          <Wand2 size={18} />
                        </button>
                      )}
                      
                      <div className="relative">
                        <button 
                          type="button"
                          aria-label="More article actions"
                          onClick={() => setShowDotsMenu(!showDotsMenu)}
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white transition-colors"
                        >
                          <MoreVertical size={18} />
                        </button>
                        
                        <AnimatePresence>
                          {showDotsMenu && (
                            <>
                              <div className="fixed inset-0 z-[90]" onClick={() => setShowDotsMenu(false)} />
                              <motion.div 
                                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                                className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl py-2 z-[100]"
                              >
                                <div className="px-4 py-1.5 mb-1 border-b border-stone-100 dark:border-stone-800">
                                  <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">Article Actions</span>
                                </div>
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setShowDotsMenu(false);
                                    const catInput = document.querySelector('input[placeholder*="Category"]') as HTMLInputElement;
                                    catInput?.focus();
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-2.5 transition-colors"
                                >
                                  <Type size={14} className="text-emerald-500" /> Edit Category
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setShowDotsMenu(false);
                                    setShowTagModal(true);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-2.5 transition-colors"
                                >
                                  <Plus size={14} className="text-blue-500" /> Add Tag
                                </button>
                                <div className="my-1.5 border-t border-stone-100 dark:border-stone-800"></div>
                                {selectedPost && (
                                  <button 
                                    type="button"
                                    onClick={async () => {
                                      setShowDotsMenu(false);
                                      const postId = selectedPost._id || selectedPost.id;
                                      if (postId) {
                                        await handleDeletePost(postId);
                                      }
                                    }}
                                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 transition-colors"
                                  >
                                    <Trash2 size={14} /> Delete Article
                                  </button>
                                )}
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setShowDotsMenu(false);
                                    setShowPurgeModal(true);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 flex items-center gap-2.5 transition-colors"
                                >
                                  <Eraser size={14} /> Clear Editor
                                </button>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                   </div>
                </div>
                  <div className="flex items-center justify-between lg:justify-end gap-2.5 flex-wrap">
                    <div className="flex items-center gap-2.5 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      <span className="font-mono hidden sm:inline">
                        {wordCount.toLocaleString()} words · {readTimeMins} min
                      </span>
                      {autoSaveStatus === 'saving' && (
                        <span className="text-stone-500 dark:text-stone-400 font-medium whitespace-nowrap">Saving draft...</span>
                      )}
                      {autoSaveStatus === 'saved' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
                          <Save size={11} />
                          Saved {lastSavedTime?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                      {autoSaveStatus === 'error' && (
                        <span className="text-rose-600 dark:text-rose-400 font-medium whitespace-nowrap">Auto-save failed</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <select 
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        disabled={!isAdminOrEditor}
                        aria-label="Article publish status"
                        className="bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 rounded-xl px-3 py-2 min-h-[40px] text-xs md:text-sm font-semibold text-stone-700 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 disabled:opacity-50 transition-colors cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800"
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                  
                      <button 
                        type="button"
                        onClick={() => setIsPreviewOpen(true)}
                        aria-label="Preview article"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-stone-50 dark:bg-stone-800 text-stone-600 dark:text-stone-300 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-700 transition-colors border border-stone-200/70 dark:border-stone-700"
                        title="Preview Article"
                      >
                        <Eye size={18} />
                      </button>
                  
                      <div className="relative">
                        <button 
                          type="button"
                          onClick={() => handleSave()}
                          disabled={loading}
                          className="bg-stone-900 dark:bg-emerald-600 text-white px-4 md:px-5 py-2 min-h-[40px] rounded-xl text-xs md:text-sm font-semibold flex items-center gap-2 hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                          title="Save Changes (Ctrl+S)"
                        >
                          {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} 
                          {loading ? 'Saving...' : 'Save'}
                        </button>

                        <AnimatePresence>
                          {showPublishConfirm && (
                            <motion.div 
                              initial={{ opacity: 0, y: 8, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 8, scale: 0.96 }}
                              className="absolute top-full right-0 mt-3 w-64 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl p-4 z-50"
                            >
                              <div className="text-center">
                                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                                   <Globe size={20} className="text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <h4 className="text-sm font-bold text-stone-900 dark:text-white mb-1">Ready to Publish?</h4>
                                <p className="text-xs text-stone-500 dark:text-stone-400 mb-4">This will make your article visible to the public immediately.</p>
                                <div className="flex gap-2">
                                  <button 
                                    type="button"
                                    onClick={() => handleSave(true)}
                                    className="flex-1 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-500 transition-colors"
                                  >
                                    Publish
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => setShowPublishConfirm(false)}
                                    className="px-3 py-2 bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-xs font-semibold rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                              <div className="absolute bottom-full right-8 -mb-px w-3 h-3 bg-white dark:bg-stone-900 border-l border-t border-stone-200 dark:border-stone-800 rotate-45" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 flex flex-col xl:flex-row gap-6 min-h-0 pb-12">
                  <div className="flex-1 flex flex-col gap-6 min-w-0">
                    <div className="bg-white dark:bg-stone-900 rounded-2xl sm:rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col relative h-[min(620px,68dvh)] sm:h-[620px] lg:flex-1 min-h-0 overflow-hidden">
                      <div className="p-2 border-b border-stone-100 dark:border-stone-800 flex items-center gap-1 text-stone-500 dark:text-stone-400 overflow-x-auto no-scrollbar bg-stone-50/70 dark:bg-stone-950/60">
                    <div className="flex items-center gap-1 px-1.5 shrink-0">
                      <button 
                        type="button"
                        aria-label="Bold"
                        onClick={() => insertFormatting('bold')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.bold ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Bold"
                      >
                        <Bold size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Italic"
                        onClick={() => insertFormatting('italic')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.italic ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Italic"
                      >
                        <Italic size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Underline"
                        onClick={() => insertFormatting('underline')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.underline ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Underline"
                      >
                        <Underline size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Strikethrough"
                        onClick={() => insertFormatting('strike')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.strike ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Strikethrough"
                      >
                        <Strikethrough size={16} />
                      </button>
                    </div>
                    
                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>
                    
                    <div className="flex items-center gap-1 px-1.5 shrink-0">
                      <button 
                        type="button"
                        aria-label="Undo"
                        onClick={() => insertFormatting('undo')} 
                        className="min-w-[34px] min-h-[34px] hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white rounded-lg transition-colors flex items-center justify-center shrink-0 text-stone-500 dark:text-stone-400" 
                        title="Undo"
                      >
                        <Undo size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Redo"
                        onClick={() => insertFormatting('redo')} 
                        className="min-w-[34px] min-h-[34px] hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white rounded-lg transition-colors flex items-center justify-center shrink-0 text-stone-500 dark:text-stone-400" 
                        title="Redo"
                      >
                        <Redo size={16} />
                      </button>
                    </div>

                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>
                    
                    <div className="flex items-center gap-1 px-1.5 shrink-0">
                      <button 
                        type="button"
                        aria-label="Heading 1"
                        onClick={() => insertFormatting('header-1')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.header === 1 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Heading 1"
                      >
                        <Heading1 size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Heading 2"
                        onClick={() => insertFormatting('header-2')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.header === 2 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Heading 2"
                      >
                        <Heading2 size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Heading 3"
                        onClick={() => insertFormatting('header-3')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.header === 3 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Heading 3"
                      >
                        <Heading3 size={16} />
                      </button>
                    </div>
                    
                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>
                    
                    <div className="flex items-center gap-1 px-1.5 shrink-0">
                      <button 
                        type="button"
                        aria-label="Bullet list"
                        onClick={() => insertFormatting('list', 'bullet')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.list === 'bullet' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Unordered List"
                      >
                        <List size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Numbered list"
                        onClick={() => insertFormatting('list', 'ordered')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.list === 'ordered' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Ordered List"
                      >
                        <ListOrdered size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Blockquote"
                        onClick={() => insertFormatting('blockquote')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.blockquote ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Quote"
                      >
                        <Quote size={16} />
                      </button>
                    </div>
                    
                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>
                    
                    <div className="flex items-center gap-1 px-1.5 shrink-0">
                      <button 
                        type="button"
                        aria-label="Inline code"
                        onClick={() => insertFormatting('code')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats.code ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Inline Code"
                      >
                        <Code size={16} />
                      </button>
                      <button 
                        type="button"
                        aria-label="Code block"
                        onClick={() => insertFormatting('code-block')} 
                        className={`min-w-[34px] min-h-[34px] rounded-lg transition-colors flex items-center justify-center shrink-0 ${activeFormats['code-block'] ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white text-stone-500 dark:text-stone-400'}`} 
                        title="Code Block"
                      >
                        <Type size={16} />
                      </button>
                      <button type="button" aria-label="Horizontal rule" onClick={() => {
                        if (quillRef.current) {
                          const quill = quillRef.current.getEditor();
                          const range = quill.getSelection();
                          if (range) {
                            quill.insertText(range.index, '\n---\n');
                          }
                        }
                      }} className="min-w-[34px] min-h-[34px] hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white rounded-lg transition-colors flex items-center justify-center shrink-0 text-stone-500 dark:text-stone-400" title="Horizontal Rule"><Minus size={16} /></button>
                    </div>

                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>

                    {/* Alignment tools */}
                    <div className="flex items-center gap-1 px-1.5 shrink-0">
                      <button type="button" aria-label="Align left" onClick={() => {
                        if (quillRef.current) {
                          const quill = quillRef.current.getEditor();
                          const range = quill.getSelection(true);
                          quill.format('align', false);
                          quill.setSelection(range.index, 0);
                        }
                      }} className="min-w-[34px] min-h-[34px] hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white rounded-lg transition-colors flex items-center justify-center shrink-0 text-stone-500 dark:text-stone-400" title="Align Left"><AlignLeft size={16} /></button>
                      <button type="button" aria-label="Align center" onClick={() => {
                        if (quillRef.current) quillRef.current.getEditor().format('align', 'center');
                      }} className="min-w-[34px] min-h-[34px] hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white rounded-lg transition-colors flex items-center justify-center shrink-0 text-stone-500 dark:text-stone-400" title="Align Center"><AlignCenter size={16} /></button>
                      <button type="button" aria-label="Align right" onClick={() => {
                        if (quillRef.current) quillRef.current.getEditor().format('align', 'right');
                      }} className="min-w-[34px] min-h-[34px] hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white rounded-lg transition-colors flex items-center justify-center shrink-0 text-stone-500 dark:text-stone-400" title="Align Right"><AlignRight size={16} /></button>
                    </div>
                    
                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>

                     <div className="relative">
                      <button 
                        type="button"
                        aria-label="Rewrite section with AI"
                        onClick={() => setShowToneDropdown(!showToneDropdown)}
                        onMouseDown={(e) => e.preventDefault()}
                        disabled={aiLoading || !content}
                        className={`min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center transition-colors shrink-0 ${showToneDropdown ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'}`}
                        title="Rewrite Selected Section with AI (Choose Tone)"
                      >
                        {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                      </button>
                      
                      <AnimatePresence>
                        {showToneDropdown && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setShowToneDropdown(false)} />
                            <motion.div 
                              initial={{ opacity: 0, scale: 0.96, y: 8 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.96, y: 8 }}
                              className="absolute left-0 top-full mt-2 w-48 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-xl py-2 z-50 overflow-hidden"
                            >
                              <div className="px-3.5 py-1.5 border-b border-stone-100 dark:border-stone-800 mb-1 flex items-center justify-between">
                                <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">Rewrite Tone</span>
                                <Sparkles size={12} className="text-emerald-500" />
                              </div>
                              {AI_TONES.map(tone => (
                                <button
                                  key={tone.id}
                                  type="button"
                                  onClick={() => {
                                    setAiTone(tone.id);
                                    setShowToneDropdown(false);
                                    handleRewriteSection(tone.id);
                                  }}
                                  onMouseDown={(e) => e.preventDefault()}
                                  className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between transition-colors ${aiTone === tone.id ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300' : 'text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white'}`}
                                >
                                  {tone.label}
                                  {aiTone === tone.id && <span className="text-[11px] font-medium">Active</span>}
                                </button>
                              ))}
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                    
                    <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1 shrink-0"></div>
                    
                    <button
                      type="button"
                      aria-label="Insert Link"
                      onClick={() => insertFormatting('link')}
                      className={`min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center transition-colors shrink-0 ${activeFormats.link ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'text-stone-500 dark:text-stone-400 hover:bg-white dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-white'}`}
                      title="Insert Link"
                    >
                      <Link2 size={16} />
                    </button>

                    <button 
                      type="button"
                      aria-label="Insert Image or Media"
                      onClick={() => {
                        setMediaTarget('content');
                        setShowMediaInsertModal(true);
                      }} 
                      className="min-w-[34px] min-h-[34px] hover:bg-emerald-50 dark:hover:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 rounded-lg flex items-center justify-center transition-colors shrink-0" 
                      title="Insert Image / Media Library"
                    >
                      <ImageIcon size={16} />
                    </button>
                  </div>
                  
                  <div className="flex-1 flex flex-col quill-container">
                    <ReactQuill 
                      ref={quillRef}
                      value={content}
                      onChange={(newContent) => {
                        setContent(newContent);
                        if (quillRef.current) {
                          setActiveFormats(quillRef.current.getEditor().getFormat());
                        }
                      }}
                      onChangeSelection={(range) => {
                        if (quillRef.current) {
                          setActiveFormats(quillRef.current.getEditor().getFormat(range || undefined));
                        }
                      }}
                      placeholder="Write your article here..."
                      theme="snow"
                      modules={{
                        toolbar: false // Using our custom toolbar
                      }}
                      className="flex-1 flex flex-col"
                    />
                    <style>{`
                      .quill-container .ql-container {
                        border: none !important;
                        font-family: inherit;
                        font-size: 1rem;
                        flex: 1;
                        display: flex;
                        flex-direction: column;
                      }
                      .quill-container .ql-editor {
                        padding: 2rem 2.25rem;
                        flex: 1;
                        min-height: 360px;
                        color: #1c1917;
                        line-height: 1.75;
                        font-size: 1.0625rem;
                        overflow-y: auto;
                      }
                      @media (max-width: 640px) {
                        .quill-container .ql-editor {
                          padding: 1.25rem;
                          font-size: 1rem;
                          min-height: 280px;
                        }
                        .quill-container .ql-editor.ql-blank::before {
                          left: 1.25rem !important;
                        }
                      }
                      .quill-container .ql-editor.ql-blank::before {
                        left: 2.25rem;
                        color: #78716c;
                        font-style: italic;
                      }
                      .dark .quill-container .ql-editor {
                        color: #e7e5e4;
                      }
                      .dark .quill-container .ql-editor.ql-blank::before {
                        color: #78716c;
                      }
                      .quill-container .ql-editor h1 { font-family: serif; font-size: 2.25rem; font-weight: bold; margin-bottom: 1.25rem; }
                      .quill-container .ql-editor h2 { font-family: serif; font-size: 1.75rem; font-weight: bold; margin-top: 1.75rem; margin-bottom: 0.85rem; }
                      .quill-container .ql-editor h3 { font-family: serif; font-size: 1.375rem; font-weight: bold; margin-top: 1.35rem; margin-bottom: 0.65rem; }
                      .quill-container .ql-editor p { margin-bottom: 1.15rem; }
                      .quill-container .ql-editor blockquote { background: rgba(16, 185, 129, 0.06); border: 1px solid rgba(16, 185, 129, 0.16); border-radius: 0.75rem; padding: 0.85rem 1.25rem; font-style: italic; color: #44403c; margin: 1.25rem 0; }
                      .dark .quill-container .ql-editor blockquote { background: rgba(16, 185, 129, 0.08); border-color: rgba(16, 185, 129, 0.22); color: #d6d3d1; }
                    `}</style>
                  </div>
                </div>
              </div>

              <div className="w-full xl:w-76 flex flex-col gap-6 shrink-0">
                {/* Meta details */}
                 <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm p-6 space-y-6 transition-colors">
                    <div className="flex items-center justify-between">
                       <h4 className="text-xs font-bold text-stone-900 dark:text-white uppercase tracking-wider">Article Tools</h4>
                       <Sparkles size={14} className="text-emerald-500" />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2.5">
                      <button 
                        type="button"
                        onClick={() => setShowAiGeneratorModal(true)}
                        disabled={aiLoading}
                        className="flex flex-col items-center justify-center gap-2 p-3.5 bg-stone-50 dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800 rounded-2xl hover:border-emerald-500 dark:hover:border-emerald-500 hover:bg-white dark:hover:bg-stone-900 transition-colors group disabled:opacity-50"
                      >
                        <Wand2 size={18} className="text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform" />
                        <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">Draft AI</span>
                      </button>
                      <button 
                        type="button"
                        onClick={handleSEO}
                        disabled={aiLoading}
                        className="flex flex-col items-center justify-center gap-2 p-3.5 bg-stone-50 dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800 rounded-2xl hover:border-blue-500 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-stone-900 transition-colors group disabled:opacity-50"
                      >
                        <Globe size={18} className="text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform" />
                        <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">SEO Tags</span>
                      </button>
                      <button 
                        type="button"
                        onClick={handleSummarize}
                        disabled={aiLoading}
                        className="flex flex-col items-center justify-center gap-2 p-3.5 bg-stone-50 dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800 rounded-2xl hover:border-amber-500 dark:hover:border-amber-500 hover:bg-white dark:hover:bg-stone-900 transition-colors group disabled:opacity-50"
                      >
                        <PanelRight size={18} className="text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform" />
                        <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">Summary</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setMediaTarget('content');
                          setShowMediaInsertModal(true);
                        }}
                        className="flex flex-col items-center justify-center gap-2 p-3.5 bg-stone-50 dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800 rounded-2xl hover:border-indigo-500 dark:hover:border-indigo-500 hover:bg-white dark:hover:bg-stone-900 transition-colors group"
                      >
                        <ImageIcon size={18} className="text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform" />
                        <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">Media</span>
                      </button>
                    </div>

                    <div className="pt-4 border-t border-stone-100 dark:border-stone-800 space-y-4">
                       <div>
                         <label className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-1.5 block">Permalink Slug</label>
                        <input 
                          value={slug}
                          onChange={(e) => setSlug(e.target.value)}
                          placeholder="article-slug"
                          className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200/80 dark:border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 font-mono"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                           <label className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Meta Tag</label>
                           <button type="button" onClick={handleSEO} className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg transition-colors" title="Generate with AI">
                             <Sparkles size={14} />
                           </button>
                        </div>
                        <input 
                          value={seoTitle}
                          onChange={(e) => setSeoTitle(e.target.value)}
                          placeholder="Meta title"
                          className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200/80 dark:border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 mb-2"
                        />
                        <textarea 
                          value={seoDescription}
                          onChange={(e) => setSeoDescription(e.target.value)}
                          placeholder="Meta description"
                          className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200/80 dark:border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 min-h-[64px]"
                        />
                      </div>
                      
                      <div>
                        <label className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-1.5 block">Featured Image</label>
                        <div className="space-y-3">
                          {featuredImage ? (
                            <div className="relative group rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800">
                              <img src={featuredImage} alt="Featured preview" referrerPolicy="no-referrer" className="w-full aspect-video object-cover" />
                              <button 
                                type="button"
                                aria-label="Remove featured image"
                                onClick={() => setFeaturedImage('')}
                                className="absolute top-2 right-2 p-1.5 bg-white/90 dark:bg-stone-900/90 backdrop-blur shadow-sm rounded-lg text-rose-500 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <button 
                              type="button"
                              onClick={() => {
                                setMediaTarget('featured');
                                setShowMediaInsertModal(true);
                              }}
                              className="w-full aspect-video border-2 border-dashed border-stone-200 dark:border-stone-800 rounded-2xl flex flex-col items-center justify-center gap-2 text-stone-400 dark:text-stone-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-400 dark:hover:border-emerald-700 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors group"
                            >
                              <div className="p-2.5 bg-stone-100 dark:bg-stone-800 rounded-xl group-hover:bg-emerald-50 dark:group-hover:bg-emerald-900/30 transition-colors">
                                <ImageIcon size={18} />
                              </div>
                              <span className="text-[11px] font-semibold uppercase tracking-wider">Set Featured</span>
                            </button>
                          )}
                          
                          <button 
                            type="button"
                            onClick={() => setShowImagePrompt(!showImagePrompt)}
                            className="w-full text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-2 py-2.5 border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                          >
                            <Sparkles size={13} /> AI Magic Image
                          </button>
                          
                          <AnimatePresence>
                            {showImagePrompt && (
                              <motion.div 
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="space-y-3 pt-1 overflow-hidden"
                              >
                                <textarea 
                                  value={imagePrompt}
                                  onChange={(e) => setImagePrompt(e.target.value)}
                                  placeholder="Describe the image you want AI to generate..."
                                  className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200/80 dark:border-stone-800 rounded-xl p-3 text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 min-h-[80px]"
                                />
                                <div className="flex flex-wrap gap-1.5">
                                  {stylePresets.map(s => (
                                    <button 
                                      type="button"
                                      key={s.id}
                                      onClick={() => setImageStyle(s.id)}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${imageStyle === s.id ? 'bg-emerald-600 text-white' : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'}`}
                                    >
                                      {s.label}
                                    </button>
                                  ))}
                                </div>
                                <button 
                                  type="button"
                                  onClick={handleAiImageGen}
                                  disabled={aiLoading || !imagePrompt}
                                  className="w-full bg-stone-900 dark:bg-emerald-600 text-white rounded-xl py-2.5 text-xs font-semibold hover:bg-stone-800 dark:hover:bg-emerald-500 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                                >
                                  {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />} 
                                  Generate Image
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                           <label className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">Summary</label>
                           <button type="button" onClick={handleSummarize} className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg transition-colors" title="Generate Summary">
                             <Sparkles size={14} />
                           </button>
                        </div>
                        <textarea 
                          value={excerpt}
                          onChange={(e) => setExcerpt(e.target.value)}
                          placeholder="Brief excerpt shown on your blog feed..."
                          className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200/80 dark:border-stone-800 rounded-xl px-3 py-2 text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 dark:placeholder:text-stone-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 min-h-[96px]"
                        />
                      </div>
                   </div>
                </div>
              </div>
            </div>
          </motion.div>
          ) : (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 min-h-[400px] flex flex-col items-center justify-center p-6 sm:p-12 text-center bg-white dark:bg-stone-900 rounded-3xl border border-stone-200/80 dark:border-stone-800"
            >
               <div className="w-20 h-20 bg-stone-100 dark:bg-stone-800 rounded-3xl flex items-center justify-center text-stone-400 dark:text-stone-500 mb-6">
                  <FileText size={36} />
               </div>
               <h2 className="text-2xl md:text-3xl font-serif font-bold text-stone-900 dark:text-white mb-3">Choose an article to edit</h2>
               <p className="text-stone-600 dark:text-stone-400 max-w-sm mb-8 text-sm leading-relaxed">Select an article from your list, or create a draft to open the editor.</p>
               <button 
                type="button"
                onClick={handleCreatePost}
                disabled={loading}
                className="bg-stone-900 dark:bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors flex items-center gap-2.5 active:scale-[0.99] shadow-sm disabled:opacity-50"
               >
                 {loading ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} Create New Story
               </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Media Manager Modal */}
      <AnimatePresence>
        {showMediaInsertModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-8 bg-stone-900/40 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="bg-white dark:bg-stone-900 w-full max-w-3xl h-[82vh] rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-stone-200 dark:border-stone-800 transition-colors"
            >
               <div className="p-4 sm:p-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                      <ImageIcon size={18} />
                    </div>
                    <h3 className="font-serif font-bold text-stone-900 dark:text-white">Media Library</h3>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <label className="bg-stone-900 dark:bg-emerald-600 text-white px-4 py-2 min-h-[40px] flex items-center rounded-xl text-xs font-semibold cursor-pointer hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap">
                      Upload New
                      <input type="file" multiple className="hidden" onChange={handleFileUpload} accept="image/*" />
                    </label>
                    <button type="button" aria-label="Close media library" onClick={() => setShowMediaInsertModal(false)} className="min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl text-stone-500 dark:text-stone-400">
                      <X size={18} />
                    </button>
                  </div>
               </div>
               
               <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                  {/* External URL Input */}
                  <div className="mb-6 bg-stone-50 dark:bg-stone-950 p-4 rounded-2xl border border-stone-200/70 dark:border-stone-800 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-semibold text-stone-600 dark:text-stone-300">External Image URL</label>
                      <Globe size={13} className="text-stone-400 dark:text-stone-500" />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                       <input 
                        type="url"
                        value={externalImageUrl}
                        onChange={(e) => setExternalImageUrl(e.target.value)}
                        placeholder="https://example.com/image.jpg"
                        className="flex-1 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-xl px-4 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 placeholder:text-stone-400 dark:placeholder:text-stone-600 transition-colors"
                       />
                       <button 
                        type="button"
                        onClick={() => {
                          if (!externalImageUrl) return;
                          if (mediaTarget === 'content' && quillRef.current) {
                            const quill = quillRef.current.getEditor();
                            const range = quill.getSelection(true);
                            if (externalImageUrl.match(/\.(mp4|webm|ogg)$/i) || externalImageUrl.match(/\.(mp3|wav)$/i)) {
                               quill.insertEmbed(range.index, 'video', externalImageUrl);
                            } else {
                               quill.insertEmbed(range.index, 'image', externalImageUrl);
                            }
                          } else {
                            setFeaturedImage(externalImageUrl);
                          }
                          setExternalImageUrl('');
                          setShowMediaInsertModal(false);
                        }}
                        className="bg-stone-900 dark:bg-emerald-600 text-white px-5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold hover:bg-stone-800 dark:hover:bg-emerald-500 transition-colors shrink-0 whitespace-nowrap"
                       >
                         Use URL
                       </button>
                    </div>
                  </div>

                  {uploadProgress !== null && (
                    <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/30 transition-colors">
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 tabular-nums">Uploading files ({Math.round(uploadProgress)}%)</span>
                        </div>
                        <div className="h-1.5 w-full bg-emerald-200/50 dark:bg-emerald-900/30 rounded-full overflow-hidden">
                           <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                            className="h-full bg-emerald-500"
                           />
                        </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                     {gallery.map(img => (
                       <motion.div 
                        key={img._id || img.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        whileHover={{ scale: 1.02 }}
                        className="group relative aspect-square rounded-2xl overflow-hidden bg-stone-50 dark:bg-stone-950 border border-stone-200/70 dark:border-stone-800 cursor-pointer transition-colors"
                        onClick={() => {
                          if (mediaTarget === 'content' && quillRef.current) {
                            const quill = quillRef.current.getEditor();
                            const range = quill.getSelection(true);
                            if (img.type === 'video' || img.type === 'audio') {
                              quill.insertEmbed(range.index, 'video', img.url);
                            } else if (img.type === 'ebook') {
                              quill.insertText(range.index, img.name || 'Document', 'link', img.url);
                            } else {
                              quill.insertEmbed(range.index, 'image', img.url);
                            }
                          } else {
                            setFeaturedImage(img.url);
                          }
                          setShowMediaInsertModal(false);
                        }}
                       >
                          {img.type === 'image' || !img.type ? (
                            <img src={img.url} alt={img.name || 'Media thumbnail'} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : img.type === 'video' ? (
                            <div className="w-full h-full bg-stone-900 flex items-center justify-center text-white">
                               <Video size={30} className="opacity-70" />
                            </div>
                          ) : img.type === 'audio' ? (
                            <div className="w-full h-full bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                               <Music size={30} />
                            </div>
                          ) : (
                            <div className="w-full h-full bg-stone-50 dark:bg-stone-900 flex flex-col items-center justify-center text-stone-500 dark:text-stone-400">
                               <FileText size={30} />
                               <span className="text-[11px] font-semibold mt-2 truncate w-full px-2 text-center">{img.name}</span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-stone-900/0 group-hover:bg-stone-900/40 transition-colors flex items-center justify-center">
                             <Plus size={24} className="text-white opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all" />
                          </div>
                       </motion.div>
                     ))}
                  </div>
                  {gallery.length === 0 && (
                    <div className="text-center py-16 text-stone-500 dark:text-stone-400">
                       <ImageIcon size={40} className="mx-auto mb-3 opacity-40" />
                       <p className="text-sm font-medium">Your media library is empty. Upload an image above to get started.</p>
                    </div>
                  )}
               </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
