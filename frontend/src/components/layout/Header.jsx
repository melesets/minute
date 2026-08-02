import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell } from 'lucide-react';
import { format } from 'date-fns';

const Header = ({ sidebarOpen, setSidebarOpen }) => {
  const location = useLocation();
  
  // Dynamic title based on route
  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return { am: 'ዳሽቦርድ', en: 'Dashboard' };
      case '/meetings': return { am: 'የስብሰባ ዝርዝር', en: 'Meetings' };
      case '/meetings/new': return { am: 'አዲስ ስብሰባ', en: 'New Meeting' };
      case '/search': return { am: 'ፍለጋ', en: 'Search' };
      case '/admin': return { am: 'አስተዳደር', en: 'Admin' };
      default: 
        if (location.pathname.startsWith('/meetings/')) {
          return { am: 'የስብሰባ ደቂቃ', en: 'Minute Details' };
        }
        return { am: 'ስርዓት', en: 'System' };
    }
  };

  const title = getPageTitle();
  const today = new Date();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6 shadow-sm z-10 shrink-0">
      <div className="flex items-center space-x-4">
        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-md hover:bg-gray-100 text-gray-500 md:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div>
          <h2 className="text-xl font-bold text-hospital-dark font-ethiopic">{title.am}</h2>
          <div className="flex items-center text-xs text-gray-500">
            <span className="font-sans">{title.en}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <div className="hidden md:block text-right">
          <p className="text-sm font-medium text-hospital-dark">
            {/* Simple date display for now */}
            {format(today, 'MMM dd, yyyy')}
          </p>
          <p className="text-xs text-gray-500">Hawassa, Ethiopia</p>
        </div>
        
        <button className="relative p-2 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
      </div>
    </header>
  );
};

export default Header;
