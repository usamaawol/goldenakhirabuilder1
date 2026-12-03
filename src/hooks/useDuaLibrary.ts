import { useState, useEffect } from 'react';
import { Dua, DUA_LIBRARY } from '@/lib/duaData';

export function useDuaLibrary() {
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('dua-favorites');
    return saved ? JSON.parse(saved) : [];
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('dua-favorites', JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (duaId: string) => {
    setFavorites(prev => 
      prev.includes(duaId) 
        ? prev.filter(id => id !== duaId) 
        : [...prev, duaId]
    );
  };

  const filteredDuas = DUA_LIBRARY.filter(dua => {
    const matchesSearch = 
      dua.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dua.arabic.includes(searchQuery) ||
      dua.translation.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory ? dua.category === selectedCategory : true;
    
    return matchesSearch && matchesCategory;
  });

  const favoriteDuas = DUA_LIBRARY.filter(dua => favorites.includes(dua.id));

  return {
    filteredDuas,
    favoriteDuas,
    favorites,
    toggleFavorite,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory
  };
}
