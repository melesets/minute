import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Users, FileText, CheckCircle, Clock, ArrowRight, Plus, Search, Settings } from 'lucide-react';
import Button from '../components/ui/Button';
import api from '../services/api';

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState([
    { title: 'የዚህ ወር ስብሰባዎች', enTitle: 'Meetings this month', value: '0', icon: FileText, color: 'text-blue-500', bg: 'bg-blue-100' },
    { title: 'ንቁ ክፍሎች', enTitle: 'Active Units', value: '0', icon: Users, color: 'text-hospital-green', bg: 'bg-green-100' },
    { title: 'የሚጠበቁ ተግባራት', enTitle: 'Pending Actions', value: '0', icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-100' },
    { title: 'ፊርማ የሚጠብቁ', enTitle: 'Awaiting Signatures', value: '0', icon: CheckCircle, color: 'text-purple-500', bg: 'bg-purple-100' },
  ]);
  const [recentMeetings, setRecentMeetings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [meetingsRes, unitsRes] = await Promise.allSettled([
          api.get('/meetings'),
          api.get('/units'),
        ]);

        const meetings = meetingsRes.status === 'fulfilled' ? meetingsRes.value.data.data : [];
        const units = unitsRes.status === 'fulfilled' ? unitsRes.value.data.data : [];

        const now = new Date();
        const thisMonth = meetings.filter(m => {
          const d = new Date(m.date);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });

        const pendingActions = meetings.reduce((count, m) => {
          return count;
        }, 0);

        const awaitingSig = meetings.filter(m => m.status === 'completed').length;

        setStats([
          { title: 'የዚህ ወር ስብሰባዎች', enTitle: 'Meetings this month', value: String(thisMonth.length || meetings.length), icon: FileText, color: 'text-blue-500', bg: 'bg-blue-100' },
          { title: 'ንቁ ክፍሎች', enTitle: 'Active Units', value: String(units.length), icon: Users, color: 'text-hospital-green', bg: 'bg-green-100' },
          { title: 'የሚጠበቁ ተግባራት', enTitle: 'Pending Actions', value: String(pendingActions), icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-100' },
          { title: 'ፊርማ የሚጠብቁ', enTitle: 'Awaiting Signatures', value: String(awaitingSig), icon: CheckCircle, color: 'text-purple-500', bg: 'bg-purple-100' },
        ]);

        setRecentMeetings(meetings.slice(0, 5));
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'draft': return <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">ረቂቅ</span>;
      case 'in_progress': return <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-200">በሂደት</span>;
      case 'completed': return <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">ተጠናቋል</span>;
      case 'signed': return <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-hospital-light text-hospital-green border border-green-200">ተፈርሟል</span>;
      default: return <span className="px-1.5 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">{status}</span>;
    }
  };

  const displayName = user?.full_name?.split(' ')[0] || user?.username || 'User';

  return (
    <div className="font-ethiopic space-y-4 sm:space-y-6 max-w-7xl mx-auto">
      {/* Welcome Section */}
      <div className="glass-card p-4 sm:p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 border-l-4 border-l-hospital-green">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-hospital-dark mb-0.5 sm:mb-1">
            እንኳን ደህና መጡ, {displayName}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 font-sans">Welcome back to the Digital Minute Book System</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => navigate('/meetings/new')} className="shadow-lg text-xs sm:text-sm">
            <Plus className="w-4 h-4 sm:w-5 sm:h-5 mr-1" />
            <span className="mr-1">አዲስ ስብሰባ</span>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="glass-card p-3 sm:p-5 md:p-6 hover:-translate-y-1 transition-transform duration-300 group cursor-default">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] sm:text-sm font-medium text-gray-500 mb-0.5 sm:mb-1">{stat.title}</p>
                <p className="text-[8px] sm:text-[10px] font-sans text-gray-400 mb-1.5 sm:mb-3 uppercase tracking-wider">{stat.enTitle}</p>
                <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-hospital-dark group-hover:text-hospital-green transition-colors">{stat.value}</h3>
              </div>
              <div className={`p-1.5 sm:p-2 md:p-3 rounded-lg sm:rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Recent Meetings */}
        <div className="lg:col-span-2 glass-card overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-gray-100 flex justify-between items-center bg-white/50">
            <div>
              <h2 className="text-sm sm:text-lg font-bold text-hospital-dark">የቅርብ ጊዜ ስብሰባዎች</h2>
              <p className="text-[10px] sm:text-xs text-gray-500 font-sans">Recent Meetings</p>
            </div>
            <button
              onClick={() => navigate('/meetings')}
              className="text-xs sm:text-sm font-medium text-hospital-green hover:text-green-800 flex items-center group"
            >
              ሁሉንም እይ
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-1 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <div className="p-0">
            {loading ? (
              <div className="p-6 sm:p-8 text-center text-gray-400">
                <div className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin mx-auto mb-2"></div>
                <span className="text-xs sm:text-sm">Loading...</span>
              </div>
            ) : recentMeetings.length === 0 ? (
              <div className="p-6 sm:p-8 text-center text-gray-400 font-ethiopic text-xs sm:text-sm">
                ምንም ስብሰባ አልተገኘም
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {recentMeetings.map((meeting) => (
                  <li key={meeting.id} className="hover:bg-hospital-light/30 transition-colors">
                    <button
                      onClick={() => navigate(`/meetings/${meeting.id}`)}
                      className="w-full text-left px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-hospital-dark text-sm sm:text-base mb-0.5 truncate">{meeting.meeting_type || meeting.meeting_type_am || 'Meeting'}</span>
                        <span className="text-[10px] sm:text-sm text-gray-500 font-sans">{meeting.date}</span>
                      </div>
                      <div className="shrink-0 ml-2">
                        {getStatusBadge(meeting.status)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Quick Links / Info */}
        <div className="glass-card p-4 sm:p-6 flex flex-col">
          <h2 className="text-base sm:text-lg font-bold text-hospital-dark mb-0.5 sm:mb-1">ፈጣን አገናኞች</h2>
          <p className="text-[10px] sm:text-xs text-gray-500 font-sans mb-4 sm:mb-6">Quick Links</p>

          <div className="space-y-2.5 sm:space-y-4 flex-1">
            <button onClick={() => navigate('/search')} className="w-full flex items-center p-3 sm:p-4 border border-gray-200 rounded-xl hover:border-hospital-green hover:bg-green-50/50 transition-colors group">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3 sm:mr-4 group-hover:scale-110 transition-transform shrink-0">
                <Search className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="text-left">
                <p className="font-medium text-hospital-dark text-xs sm:text-sm">የስብሰባ ፍለጋ</p>
                <p className="text-[9px] sm:text-xs text-gray-500 font-sans">Search Minutes</p>
              </div>
            </button>

            {user?.role === 'admin' && (
              <button onClick={() => navigate('/admin')} className="w-full flex items-center p-3 sm:p-4 border border-gray-200 rounded-xl hover:border-hospital-green hover:bg-green-50/50 transition-colors group">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mr-3 sm:mr-4 group-hover:scale-110 transition-transform shrink-0">
                  <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-hospital-dark text-xs sm:text-sm">የስርዓት አስተዳደር</p>
                  <p className="text-[9px] sm:text-xs text-gray-500 font-sans">System Admin</p>
                </div>
              </button>
            )}
          </div>

          <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-hospital-dark rounded-xl text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 sm:w-32 h-24 sm:h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
            <p className="font-bold text-xs sm:text-base mb-0.5 sm:mb-1">እገዛ ይፈልጋሉ?</p>
            <p className="text-[10px] sm:text-sm text-gray-300 font-sans mb-2 sm:mb-3">Need help with the system?</p>
            <button className="text-[10px] sm:text-sm font-medium text-hospital-gold hover:text-white transition-colors">
              ማኑዋል ያንብቡ →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
