import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Search as SearchIcon, ChevronLeft, ChevronRight, FileText, Plus } from 'lucide-react';
import Button from '../components/ui/Button';
import api from '../services/api';

const ITEMS_PER_PAGE = 10;

const MeetingListPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [meetings, setMeetings] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterUnit, setFilterUnit] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meetingsRes, unitsRes] = await Promise.allSettled([
          api.get('/meetings'),
          api.get('/units'),
        ]);
        if (meetingsRes.status === 'fulfilled') setMeetings(meetingsRes.value.data.data || []);
        if (unitsRes.status === 'fulfilled') setUnits(unitsRes.value.data.data || []);
      } catch (error) {
        console.error('Failed to load meetings:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const unitMap = useMemo(() => {
    const map = {};
    units.forEach(u => { map[u.id] = u.name; });
    return map;
  }, [units]);

  const filteredMeetings = useMemo(() => {
    return meetings.filter(m => {
      const matchesSearch = !searchTerm ||
        (m.meeting_type && m.meeting_type.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (m.meeting_type_am && m.meeting_type_am.includes(searchTerm)) ||
        (m.venue && m.venue.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesUnit = !filterUnit || m.service_unit_id === filterUnit;
      const matchesStatus = !filterStatus || m.status === filterStatus;
      return matchesSearch && matchesUnit && matchesStatus;
    });
  }, [meetings, searchTerm, filterUnit, filterStatus]);

  const totalPages = Math.ceil(filteredMeetings.length / ITEMS_PER_PAGE);
  const paginatedMeetings = filteredMeetings.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'draft': return <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">ረቂቅ / Draft</span>;
      case 'in_progress': return <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">በሂደት ላይ</span>;
      case 'completed': return <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">ተጠናቋል</span>;
      case 'signed': return <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-hospital-light text-hospital-green border border-green-200">ተፈርሟል</span>;
      default: return <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">{status}</span>;
    }
  };

  return (
    <div className="font-ethiopic space-y-4 sm:space-y-6 max-w-7xl mx-auto h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-hospital-dark">የስብሰባ ዝርዝር</h1>
          <p className="text-xs sm:text-sm text-gray-500 font-sans">Meetings Directory</p>
        </div>
        <Button onClick={() => navigate('/meetings/new')} className="shadow-md text-xs sm:text-sm">
          <Plus className="w-4 h-4 sm:w-5 sm:h-5 mr-1" />
          <span className="mr-1">አዲስ ስብሰባ</span>
        </Button>
      </div>

      <div className="glass-card flex-1 flex flex-col overflow-hidden shadow-sm border border-gray-200/60">
        {/* Filters and Search Bar */}
        <div className="p-3 sm:p-4 border-b border-gray-100 bg-white/50 flex flex-col gap-3">
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <SearchIcon className="h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-9 sm:pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-hospital-green focus:border-hospital-green text-xs sm:text-sm transition-colors"
              placeholder="በክፍል፣ ቀን ወይም ሰብሳቢ ይፈልጉ..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>

          <div className="flex gap-2 w-full">
            <select
              value={filterUnit}
              onChange={(e) => { setFilterUnit(e.target.value); setCurrentPage(1); }}
              className="flex-1 px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg bg-white text-xs sm:text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-hospital-green"
            >
              <option value="">ሁሉም ክፍሎች</option>
              {units.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
              className="flex-1 px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg bg-white text-xs sm:text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-hospital-green"
            >
              <option value="">ሁሉም ሁኔታ</option>
              <option value="draft">ረቂቅ / Draft</option>
              <option value="in_progress">በሂደት ላይ</option>
              <option value="completed">ተጠናቋል</option>
              <option value="signed">ተፈርሟል</option>
            </select>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block flex-1 overflow-auto bg-white/40">
          {loading ? (
            <div className="p-12 text-center text-gray-400">
              <div className="w-8 h-8 border-2 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin mx-auto mb-2"></div>
              Loading meetings...
            </div>
          ) : paginatedMeetings.length === 0 ? (
            <div className="p-12 text-center text-gray-400 font-ethiopic">
              ምንም ስብሰባ አልተገኘም / No meetings found
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50/80 sticky top-0 backdrop-blur-sm z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ክፍል</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ዓይነት</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ቀን</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ሁኔታ</th>
                  <th className="relative px-6 py-3"><span className="sr-only">Edit</span></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedMeetings.map((meeting) => (
                  <tr key={meeting.id} className="hover:bg-hospital-light/30 transition-colors cursor-pointer" onClick={() => navigate(`/meetings/${meeting.id}`)}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{unitMap[meeting.service_unit_id] || 'Unknown Unit'}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{meeting.meeting_type || meeting.meeting_type_am || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-sans">{meeting.date}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(meeting.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button className="text-hospital-green hover:text-green-900 font-sans">ክፈት</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden flex-1 overflow-auto bg-white/40 p-2 sm:p-3 space-y-2 sm:space-y-3">
          {loading ? (
            <div className="p-8 text-center text-gray-400">
              <div className="w-8 h-8 border-2 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin mx-auto mb-2"></div>
              <span className="text-xs">Loading...</span>
            </div>
          ) : paginatedMeetings.length === 0 ? (
            <div className="p-8 text-center text-gray-400 font-ethiopic text-sm">
              ምንም ስብሰባ አልተገኘም
            </div>
          ) : (
            paginatedMeetings.map((meeting) => (
              <div
                key={meeting.id}
                onClick={() => navigate(`/meetings/${meeting.id}`)}
                className="bg-white rounded-xl p-3 sm:p-4 border border-gray-200 shadow-sm active:bg-hospital-light/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{unitMap[meeting.service_unit_id] || 'Unknown Unit'}</div>
                      <div className="text-[10px] text-gray-500 font-sans">{meeting.date}</div>
                    </div>
                  </div>
                  {getStatusBadge(meeting.status)}
                </div>
                <div className="text-xs text-gray-600 font-ethiopic">
                  {meeting.meeting_type || meeting.meeting_type_am || '-'}
                </div>
                <div className="mt-2 flex justify-end">
                  <span className="text-[10px] text-hospital-green font-sans font-medium">ክፈት →</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-3 sm:px-4 py-2 sm:py-3 border-t border-gray-200 flex items-center justify-between">
            <div className="flex-1 flex items-center justify-between">
              <p className="text-[10px] sm:text-sm text-gray-700 font-sans">
                {filteredMeetings.length} results
              </p>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-1.5 sm:px-2 py-1.5 sm:py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`relative inline-flex items-center px-2 sm:px-4 py-1.5 sm:py-2 border text-xs sm:text-sm font-medium ${
                        page === currentPage
                          ? 'z-10 bg-hospital-light border-hospital-green text-hospital-green'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-1.5 sm:px-2 py-1.5 sm:py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MeetingListPage;
