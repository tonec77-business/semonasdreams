'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Volume2, VolumeX, Film, BookOpen, Sparkles, ChevronRight, X, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface ShowcaseScene {
  id: string;
  title: string;
  imageUrl: string | null;
  description: string;
}

interface ShowcaseProject {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  chapterTitle: string;
  videoQuality: string;
  updatedAt: string;
  book: {
    id: string;
    title: string;
    author: string;
    genre: string | null;
    coverImageUrl: string | null;
    description: string | null;
  };
  scenes: ShowcaseScene[];
}

export function ShowcaseContent() {
  const [projects, setProjects] = useState<ShowcaseProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<ShowcaseProject | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    fetch('/api/showcase')
      .then(r => r.json())
      .then(data => {
        setProjects(data.projects || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const openPlayer = (project: ShowcaseProject) => {
    setSelectedProject(project);
    setIsPlaying(false);
    setIsMuted(true);
  };

  const closePlayer = () => {
    setSelectedProject(null);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#D4AF37]/10 via-transparent to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
          <div className="text-center">
            <Link href="/" className="inline-block mb-8">
              <div className="relative w-16 h-16 mx-auto">
                <Image src="/hummingbird-logo.png" alt="Semona's Dreams" fill className="object-contain" />
              </div>
            </Link>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6"
              style={{ fontFamily: 'Playfair Display, serif' }}
            >
              <span className="text-white">Books </span>
              <span className="bg-gradient-to-r from-[#D4AF37] to-[#F4E5A3] bg-clip-text text-transparent">Brought to Life</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-8"
            >
              Watch classic literature transformed into cinematic experiences with AI-generated
              illustrations, professional narration, and stunning motion.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center justify-center gap-6 text-sm text-gray-500"
            >
              <span className="flex items-center gap-2"><Film className="w-4 h-4 text-[#D4AF37]" /> AI Motion Video</span>
              <span className="flex items-center gap-2"><Volume2 className="w-4 h-4 text-[#D4AF37]" /> Professional Narration</span>
              <span className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#D4AF37]" /> Cinematic Scenes</span>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Gallery Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-10 h-10 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-24 text-gray-500">
            <Film className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg">Showcase coming soon — cinematic transformations are being prepared.</p>
          </div>
        ) : (
          <div className="space-y-16">
            {projects.map((project, idx) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.15 }}
                className="group"
              >
                {/* Project Card */}
                <div className="bg-gradient-to-br from-gray-900/80 to-gray-950/80 border border-gray-800/50 rounded-2xl overflow-hidden hover:border-[#D4AF37]/30 transition-all duration-500">
                  {/* Video Hero */}
                  <div
                    className="relative aspect-video cursor-pointer overflow-hidden"
                    onClick={() => openPlayer(project)}
                  >
                    {project.thumbnailUrl ? (
                      <Image
                        src={project.thumbnailUrl}
                        alt={`${project.book.title} cinematic preview`}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, 1200px"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-gray-900" />
                    )}
                    {/* Play overlay */}
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full bg-[#D4AF37]/90 flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300 shadow-2xl shadow-[#D4AF37]/30">
                        <Play className="w-8 h-8 text-black ml-1" fill="black" />
                      </div>
                    </div>
                    {/* Quality badge */}
                    <div className="absolute top-4 right-4 bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full border border-[#D4AF37]/30">
                      <span className="text-[#D4AF37] text-xs font-medium uppercase tracking-wider">AI Motion</span>
                    </div>
                  </div>

                  {/* Info Section */}
                  <div className="p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <h2
                          className="text-2xl sm:text-3xl font-bold text-white mb-1"
                          style={{ fontFamily: 'Playfair Display, serif' }}
                        >
                          {project.book.title}
                        </h2>
                        <p className="text-[#D4AF37] text-sm font-medium">by {project.book.author}</p>
                      </div>
                      {project.book.genre && (
                        <span className="shrink-0 bg-[#D4AF37]/10 text-[#D4AF37] px-3 py-1 rounded-full text-xs border border-[#D4AF37]/20">
                          {project.book.genre}
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 text-sm mb-6">
                      {project.chapterTitle}
                    </p>

                    {/* Scene Previews */}
                    {project.scenes.length > 0 && (
                      <div className="mb-6">
                        <h3 className="text-xs uppercase tracking-widest text-gray-500 mb-3 flex items-center gap-2">
                          <Sparkles className="w-3 h-3" /> Scene Previews
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                          {project.scenes.filter(s => s.imageUrl).map((scene) => (
                            <div key={scene.id} className="relative aspect-[3/2] rounded-lg overflow-hidden group/scene">
                              <Image
                                src={scene.imageUrl!}
                                alt={scene.title}
                                fill
                                className="object-cover"
                                sizes="200px"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover/scene:opacity-100 transition-opacity duration-300">
                                <span className="absolute bottom-1.5 left-2 right-2 text-[10px] text-white truncate">{scene.title}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => openPlayer(project)}
                      className="inline-flex items-center gap-2 text-[#D4AF37] hover:text-[#F4E5A3] text-sm font-medium transition-colors"
                    >
                      Watch the cinematic experience <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* CTA Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-20 text-center"
        >
          <div className="bg-gradient-to-br from-gray-900/50 to-gray-950/50 border border-[#D4AF37]/20 rounded-2xl p-10 sm:p-14">
            <BookOpen className="w-12 h-12 text-[#D4AF37] mx-auto mb-6" />
            <h2
              className="text-3xl sm:text-4xl font-bold text-white mb-4"
              style={{ fontFamily: 'Playfair Display, serif' }}
            >
              Create Your Own
            </h2>
            <p className="text-gray-400 max-w-lg mx-auto mb-8">
              Transform any book — from classics to your own stories — into a cinematic
              movie experience with AI-generated visuals and narration.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-[#D4AF37] to-[#B8962E] text-black font-semibold px-8 py-3 rounded-xl hover:shadow-lg hover:shadow-[#D4AF37]/20 transition-all duration-300"
              >
                Start Free <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/site-library"
                className="inline-flex items-center gap-2 text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 px-8 py-3 rounded-xl transition-all duration-300"
              >
                Browse 100+ Classics <BookOpen className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Video Player Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
            onClick={closePlayer}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={closePlayer}
                className="absolute -top-12 right-0 text-gray-400 hover:text-white transition-colors z-10"
              >
                <X className="w-8 h-8" />
              </button>

              {/* Title */}
              <div className="mb-4">
                <h3
                  className="text-xl sm:text-2xl font-bold text-white"
                  style={{ fontFamily: 'Playfair Display, serif' }}
                >
                  {selectedProject.book.title}
                </h3>
                <p className="text-[#D4AF37] text-sm">by {selectedProject.book.author} — {selectedProject.chapterTitle}</p>
              </div>

              {/* Video */}
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden">
                <video
                  ref={videoRef}
                  src={selectedProject.videoUrl}
                  className="w-full h-full"
                  muted={isMuted}
                  playsInline
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  poster={selectedProject.thumbnailUrl || undefined}
                />

                {/* Video Controls */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 flex items-center gap-4">
                  <button
                    onClick={togglePlay}
                    className="w-10 h-10 rounded-full bg-[#D4AF37] flex items-center justify-center hover:bg-[#F4E5A3] transition-colors"
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 text-black" />
                    ) : (
                      <Play className="w-5 h-5 text-black ml-0.5" fill="black" />
                    )}
                  </button>
                  <button
                    onClick={toggleMute}
                    className="text-gray-300 hover:text-white transition-colors"
                  >
                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </button>
                  <span className="text-gray-400 text-xs ml-auto">
                    AI Motion • Full Narration
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
