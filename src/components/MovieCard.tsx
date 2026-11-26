import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Movie } from '../types';
import { Play, Star, Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { useAppStore } from '../store';
import { useTranslation } from 'react-i18next';
import { AnimatedViews } from './AnimatedViews';

const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop";

export const MovieCard: React.FC<{ movie: Movie, featured?: boolean }> = ({ movie, featured }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { toggleFavorite, favorites } = useAppStore();
  const isFav = favorites.includes(movie.id);

  const [imgSrc, setImgSrc] = useState<string>(movie.largeImage || movie.coverImage || DEFAULT_IMAGE);
  const [thumbSrc, setThumbSrc] = useState<string>(movie.coverImage || DEFAULT_IMAGE);

  useEffect(() => {
    setImgSrc(movie.largeImage || movie.coverImage || DEFAULT_IMAGE);
    setThumbSrc(movie.coverImage || DEFAULT_IMAGE);
  }, [movie.largeImage, movie.coverImage]);

  if (featured) {
    return (
      <motion.div 
        whileTap={{ scale: 0.99 }}
        className="relative w-full h-full rounded-3xl overflow-hidden cursor-pointer shadow-2xl group bg-neutral-900"
      >
        <img 
          src={imgSrc}
          alt={movie.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000 ease-out" 
          onError={() => setImgSrc(DEFAULT_IMAGE)}
          onClick={() => navigate(`/movie/${movie.id}`)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/40 to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-transparent to-transparent z-10 pointer-events-none" />

        <div className="absolute bottom-6 left-6 right-6 z-20 space-y-3 pointer-events-auto">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 bg-red-600 text-[10px] font-bold rounded-full uppercase tracking-wider text-white">Featured</span>
            <span className="px-2.5 py-0.5 bg-white/10 text-[10px] font-bold rounded-full uppercase tracking-wider text-white">{movie.category}</span>
            {(movie.language === 'Dubbed' || movie.language === 'Subtitled') && (
              <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider text-white border ${
                movie.language === 'Dubbed' ? 'bg-blue-600/80 border-blue-400' : 'bg-purple-600/80 border-purple-400'
              }`}>
                {t(movie.language.toLowerCase())}
              </span>
            )}
            <span className="flex items-center gap-1 text-yellow-500 text-xs font-bold ml-1">
              <Star size={12} className="fill-yellow-500" /> {movie.rating}
            </span>
            <AnimatedViews baseViews={movie.views} className="text-xs text-white/80 font-bold ml-1" iconSize={12} />
          </div>

          <h2 className="text-3xl md:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-md" onClick={() => navigate(`/movie/${movie.id}`)}>
            {movie.title}
          </h2>
          
          <p className="text-white/70 max-w-lg text-xs md:text-sm line-clamp-2 leading-relaxed" onClick={() => navigate(`/movie/${movie.id}`)}>
            {movie.description}
          </p>

          <div className="flex items-center gap-3 pt-2">
            <button 
              onClick={(e) => { e.stopPropagation(); navigate(`/watch/${movie.id}`); }}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm flex items-center gap-2 transition active:scale-95 shadow-[0_0_20px_rgba(229,9,20,0.4)]"
            >
              <Play size={18} fill="currentColor" />
              <span>{t('watch')}</span>
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleFavorite(movie.id); }}
              className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition flex items-center justify-center active:scale-90 backdrop-blur-md border border-white/10"
            >
              <Heart size={18} className={isFav ? "fill-red-500 text-red-500" : ""} />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      whileTap={{ scale: 0.96 }}
      onClick={() => navigate(`/movie/${movie.id}`)}
      className="space-y-2 cursor-pointer group flex-none w-36"
    >
      <div className="aspect-[2/3] bg-neutral-900 rounded-2xl overflow-hidden relative border border-white/5 shadow-lg">
        <img 
          src={thumbSrc}
          alt={movie.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-110" 
          onError={() => setThumbSrc(DEFAULT_IMAGE)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity pointer-events-none" />
        
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10 pointer-events-none"> 
           <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center text-white shadow-[0_0_15px_rgba(229,9,20,0.6)] transform scale-75 group-hover:scale-100 transition-transform">
              <Play size={20} fill="currentColor" className="ml-0.5" />
           </div>
        </div>

        <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/60 backdrop-blur-md rounded text-[10px] font-bold text-yellow-500 flex items-center gap-1 z-20 pointer-events-none">
          <Star size={10} className="fill-yellow-500" />
          <span>{movie.rating}</span>
        </div>

        {(movie.language === 'Dubbed' || movie.language === 'Subtitled') && (
          <div className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider text-white z-20 pointer-events-none shadow-md ${
            movie.language === 'Dubbed' ? 'bg-blue-600/90' : 'bg-purple-600/90'
          }`}>
            {t(movie.language.toLowerCase())}
          </div>
        )}
      </div>

      <div>
        <h4 className="text-sm font-bold text-white group-hover:text-red-500 transition-colors truncate">{movie.title}</h4>
        <div className="flex items-center justify-between text-[11px] text-white/40">
          <p>{movie.category} • {movie.releaseYear}</p>
          <AnimatedViews baseViews={movie.views} className="text-[10px] text-white/40" iconSize={10} />
        </div>
      </div>
    </motion.div>
  );
};
