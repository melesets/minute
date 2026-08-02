import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileText, PlusCircle, Search, Settings, LogOut, ChevronLeft, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { user, logout, hasRole } = useAuth();

  const navItems = [
    { name: 'ዳሽቦርድ', enName: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'የስብሰባ ዝርዝር', enName: 'Meetings', path: '/meetings', icon: FileText },
    { name: 'አዲስ ስብሰባ', enName: 'New Meeting', path: '/meetings/new', icon: PlusCircle },
    { name: 'ፍለጋ', enName: 'Search', path: '/search', icon: Search },
  ];

  if (hasRole('admin')) {
    navItems.push({ name: 'አስተዳደር', enName: 'Admin', path: '/admin', icon: Settings });
  }

  const handleNavClick = () => {
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          fixed md:static inset-y-0 left-0 z-40
          w-64 md:w-20 md:translate-x-0
          ${isOpen ? 'md:w-64' : 'md:w-20'}
          bg-hospital-dark text-white transition-all duration-300 ease-in-out
          flex flex-col shadow-xl
        `}
      >
        {/* Logo / Close */}
        <div className="flex items-center justify-between p-4 h-16 border-b border-white/10 shrink-0">
          <div className={`flex items-center space-x-3 overflow-hidden ${!isOpen && 'md:hidden'}`}>
            <div className="w-8 h-8 rounded bg-hospital-green flex items-center justify-center shrink-0">
              <span className="font-bold text-white text-lg">H</span>
            </div>
            <div className="whitespace-nowrap">
              <h1 className="font-bold text-sm leading-tight text-hospital-cream">አዳሬ ጠቅላላ ሆስፒታል</h1>
              <p className="text-[10px] text-gray-400">Adare General Hospital</p>
            </div>
          </div>

          {/* Mobile: close button */}
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-md hover:bg-white/10 text-gray-300 md:hidden"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Desktop: collapse toggle */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-1 rounded-md hover:bg-white/10 text-gray-300 hidden md:block"
          >
            <ChevronLeft className={`w-5 h-5 transition-transform ${!isOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors group ${
                      isActive
                        ? 'bg-hospital-green text-white'
                        : 'text-gray-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                  title={!isOpen ? item.name : ''}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  <div className={`whitespace-nowrap transition-opacity overflow-hidden ${!isOpen && 'md:hidden md:opacity-0'}`}>
                    <div className="text-sm font-medium">{item.name}</div>
                    <div className="text-[10px] text-gray-400 font-sans">{item.enName}</div>
                  </div>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* User + Logout */}
        <div className="p-4 border-t border-white/10 shrink-0">
          <div className={`flex items-center ${isOpen ? 'justify-between' : 'md:justify-center'} mb-4`}>
            <div className={`flex items-center space-x-3 overflow-hidden ${!isOpen && 'md:hidden'}`}>
              <div className="w-9 h-9 rounded-full bg-hospital-gold/20 text-hospital-gold flex items-center justify-center font-bold shrink-0 text-sm">
                {user?.full_name?.charAt(0) || user?.username?.charAt(0) || 'U'}
              </div>
              <div className="whitespace-nowrap min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.full_name || user?.username}</p>
                <p className="text-xs text-gray-400 truncate capitalize">{user?.role}</p>
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            className={`w-full flex items-center ${isOpen ? 'justify-start space-x-3' : 'md:justify-center'} px-3 py-2 rounded-lg text-red-400 hover:bg-red-400/10 transition-colors`}
            title={!isOpen ? 'Logout' : ''}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className={`text-sm font-medium whitespace-nowrap ${!isOpen && 'md:hidden'}`}>ውጣ / Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
