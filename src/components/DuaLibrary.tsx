import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bookmark, BookmarkCheck, Share2, Info, BookOpen, Hash, Filter, ChevronRight } from 'lucide-react';
import { useDuaLibrary } from '@/hooks/useDuaLibrary';
import { DUA_CATEGORIES } from '@/lib/duaData';
import { useLang } from '@/contexts/langContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const DuaLibrary: React.FC = () => {
  const { t, lang } = useLang();
  const {
    filteredDuas,
    favorites,
    toggleFavorite,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory
  } = useDuaLibrary();

  const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');
  const [expandedDua, setExpandedDua] = useState<string | null>(null);

  const displayDuas = activeTab === 'all' 
    ? filteredDuas 
    : filteredDuas.filter(d => favorites.includes(d.id));

  return (
    <div className="space-y-6 w-full max-w-2xl mx-auto">
      {/* Search and Tabs */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-soft/50" />
          <Input
            placeholder={lang === 'ar' ? 'ابحث عن دعاء...' : 'Search for a Dua...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-11 h-12 rounded-2xl border-emerald-deep/10 bg-white/80 backdrop-blur-sm focus:ring-emerald-deep/20"
          />
        </div>

        <div className="flex bg-emerald-soft/5 rounded-2xl p-1 border border-emerald-deep/5">
          <button
            onClick={() => setActiveTab('all')}
            className={cn(
              "flex-1 py-2 text-xs font-bold rounded-xl transition-all",
              activeTab === 'all' ? "bg-white text-emerald-deep shadow-sm" : "text-emerald-soft/60 hover:text-emerald-deep"
            )}
          >
            {lang === 'ar' ? 'الكل' : 'All Duas'}
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={cn(
              "flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2",
              activeTab === 'favorites' ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Bookmark className={cn("w-3 h-3", activeTab === 'favorites' && "fill-emerald-deep")} />
            {lang === 'ar' ? 'المفضلة' : 'Favorites'}
          </button>
        </div>
      </div>

      {/* Category Scroll */}
      <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
        <Button
          variant={selectedCategory === null ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedCategory(null)}
          className={cn(
            "rounded-full text-[10px] font-bold h-8 px-4 whitespace-nowrap shrink-0",
            selectedCategory === null 
              ? "bg-primary text-primary-foreground" 
              : "border-border text-muted-foreground hover:bg-secondary"
          )}
        >
          {lang === 'ar' ? 'الكل' : 'All'}
        </Button>
        {DUA_CATEGORIES.map((cat) => (
          <Button
            key={cat.id}
            variant={selectedCategory === cat.id ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(cat.id)}
            className={cn(
              "rounded-full text-[10px] font-bold h-8 px-4 whitespace-nowrap shrink-0",
              selectedCategory === cat.id 
                ? "bg-primary text-primary-foreground" 
                : "border-border text-muted-foreground hover:bg-secondary"
            )}
          >
            {lang === 'ar' ? cat.ar : cat.en}
          </Button>
        ))}
      </div>

      {/* Dua List */}
      <div className="space-y-4">
        {displayDuas.length > 0 ? (
          displayDuas.map((dua) => (
            <Card 
              key={dua.id} 
              className={cn(
                "border-emerald-deep/5 overflow-hidden transition-all duration-300 rounded-[2rem]",
                expandedDua === dua.id ? "ring-2 ring-gold-premium/20" : "hover:border-emerald-deep/20"
              )}
            >
              <CardHeader 
                className="p-6 cursor-pointer select-none"
                onClick={() => setExpandedDua(expandedDua === dua.id ? null : dua.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={cn(
                        "text-[8px] uppercase tracking-tighter rounded-full h-5",
                        dua.isQuranic ? "border-gold-premium/30 text-gold-premium bg-gold-premium/5" : "border-emerald-deep/20 text-emerald-soft"
                      )}>
                        {dua.isQuranic ? (lang === 'ar' ? 'من القرآن' : 'Quranic') : (lang === 'ar' ? 'من السنة' : 'Hadith')}
                      </Badge>
                      {favorites.includes(dua.id) && <BookmarkCheck className="w-3 h-3 text-gold-premium fill-gold-premium" />}
                    </div>
                    <h3 className="font-bold text-foreground text-lg">
                      {lang === 'ar' ? dua.titleAr : dua.title}
                    </h3>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(dua.id);
                    }}
                    className={cn(
                      "rounded-full",
                      favorites.includes(dua.id) ? "text-gold-premium hover:bg-gold-premium/10" : "text-emerald-soft/40 hover:text-emerald-deep hover:bg-emerald-soft/10"
                    )}
                  >
                    <Bookmark className={cn("w-5 h-5", favorites.includes(dua.id) && "fill-gold-premium")} />
                  </Button>
                </div>
              </CardHeader>
              
              <AnimatePresence>
                {expandedDua === dua.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <CardContent className="p-6 pt-0 space-y-6">
                      <div className="bg-white dark:bg-secondary/60 rounded-3xl p-6 space-y-4 border border-emerald-deep/10 dark:border-border">
                        <p className="text-2xl font-amiri text-emerald-deep leading-loose text-center dir-rtl">
                          {dua.arabic}
                        </p>
                        
                        <div className="space-y-3 pt-4 border-t border-emerald-deep/5">
                          <p className="text-sm text-emerald-soft leading-relaxed">
                            {dua.translation}
                          </p>
                          {dua.translationOm && (
                            <p className="text-xs text-emerald-soft/60 italic leading-relaxed border-t border-emerald-deep/5 pt-2">
                              {dua.translationOm}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                        <span className="flex items-center gap-1">
                          <Info className="w-3 h-3 text-gold-premium" />
                          {dua.reference}
                        </span>
                        <Button variant="ghost" size="sm" className="h-6 text-[8px] rounded-full gap-1 text-emerald-soft/60">
                          <Share2 className="w-3 h-3" />
                          Share
                        </Button>
                      </div>
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          ))
        ) : (
          <div className="text-center py-12 space-y-4">
            <div className="w-16 h-16 bg-emerald-soft/5 rounded-full flex items-center justify-center mx-auto">
              <BookOpen className="w-8 h-8 text-emerald-soft/20" />
            </div>
            <p className="text-sm text-muted-foreground italic">
              {lang === 'ar' ? 'لم يتم العثور على أدعية' : 'No Duas found'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DuaLibrary;
