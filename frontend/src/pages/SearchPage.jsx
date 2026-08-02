import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Calendar, Users, FileText } from 'lucide-react';
import Button from '../components/ui/Button';
import api from '../services/api';

const SearchPage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [units, setUnits] = useState([]);
  const [filterUnit, setFilterUnit] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const loadUnits = async () => {
      try {
        const res = await api.get('/units');
        setUnits(res.data.data || []);
      } catch (e) {}
    };
    loadUnits();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query && !filterUnit && !dateFrom && !dateTo) return;

    setIsSearching(true);
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      if (filterUnit) params.append('unit_id', filterUnit);
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);

      const res = await api.get(`/search?${params.toString()}`);
      const data = res.data.data || [];

      setResults(data.map(item => ({
        ...item,
        snippet: query
          ? `...${highlightQuery(item.meeting_type || '', query)}...`
          : `${item.meeting_type || 'Meeting'} - ${item.unit_name || ''}`,
      })));
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const highlightQuery = (text, q) => {
    if (!q || !text) return text;
    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
  };

  return (
    <div className="font-ethiopic max-w-5xl mx-auto space-y-4 sm:space-y-6">
      <div className="text-center py-4 sm:py-8 pb-2 sm:pb-4">
        <h1 className="text-xl sm:text-3xl font-bold text-hospital-dark mb-1 sm:mb-2">የስብሰባ ደቂቃ ፍለጋ</h1>
        <p className="text-xs sm:text-gray-500 font-sans">Advanced Search</p>
      </div>

      <div className="glass-card p-4 sm:p-6 shadow-md">
        <form onSubmit={handleSearch} className="space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
                <SearchIcon className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-9 sm:pl-11 pr-3 sm:pr-4 py-3 sm:py-4 border-2 border-gray-200 rounded-xl bg-white placeholder-gray-400 focus:outline-none focus:ring-0 focus:border-hospital-green text-sm sm:text-lg transition-colors shadow-inner"
                placeholder="ቁልፍ ቃል ያስገቡ..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Button type="submit" size="lg" isLoading={isSearching} className="sm:w-32 py-3 sm:py-4 h-auto shadow-md text-sm">
              ፈልግ
            </Button>
          </div>

          {/* Filters */}
          <div className="pt-3 sm:pt-4 mt-3 sm:mt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] sm:text-sm font-medium text-gray-700 mb-1">ክፍል / Department</label>
              <select
                value={filterUnit}
                onChange={(e) => setFilterUnit(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg bg-white text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-hospital-green"
              >
                <option value="">ሁሉም (All)</option>
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] sm:text-sm font-medium text-gray-700 mb-1">ከ ቀን / From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg bg-white text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-hospital-green"
              />
            </div>
            <div>
              <label className="block text-[10px] sm:text-sm font-medium text-gray-700 mb-1">እስከ ቀን / To</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg bg-white text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-hospital-green"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => { setQuery(''); setFilterUnit(''); setDateFrom(''); setDateTo(''); setResults([]); setHasSearched(false); }}
                className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                አጽዳ (Clear)
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Results Area */}
      {isSearching ? (
        <div className="text-center py-8 sm:py-12">
          <div className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-xs sm:text-gray-500 font-sans">Searching...</p>
        </div>
      ) : hasSearched && results.length === 0 ? (
        <div className="text-center py-8 sm:py-12 text-gray-400 font-ethiopic text-sm">
          ምንም ውጤት አልተገኘም / No results found
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-3 sm:space-y-4">
          <div className="flex justify-between items-center px-1 sm:px-2">
            <h2 className="font-bold text-gray-700 text-sm sm:text-base">ውጤቶች ({results.length})</h2>
          </div>

          <div className="grid gap-3 sm:gap-4">
            {results.map((result) => (
              <div
                key={result.id}
                onClick={() => navigate(`/meetings/${result.id}`)}
                className="glass-card p-3 sm:p-5 hover:border-hospital-green transition-colors cursor-pointer group"
              >
                <div className="flex justify-between items-start gap-2 mb-2 sm:mb-3">
                  <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-hospital-light text-hospital-green flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-hospital-dark text-sm sm:text-base group-hover:text-hospital-green transition-colors truncate">
                        {result.unit_name || 'Meeting'} - {result.meeting_type || ''}
                      </h3>
                      <div className="flex items-center text-[10px] sm:text-xs text-gray-500 font-sans space-x-2 sm:space-x-3 mt-0.5">
                        <span className="flex items-center"><Calendar className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" /> {result.date}</span>
                        <span className="flex items-center"><Users className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" /> {result.status}</span>
                      </div>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/meetings/${result.id}`); }} className="text-[10px] sm:text-xs shrink-0">
                    ክፈት
                  </Button>
                </div>

                {result.snippet && (
                  <div
                    className="bg-white/60 rounded p-2 sm:p-3 text-xs sm:text-sm text-gray-700 font-sans italic border-l-2 border-hospital-gold"
                    dangerouslySetInnerHTML={{ __html: result.snippet }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default SearchPage;
