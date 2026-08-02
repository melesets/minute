import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username || !password) {
      setError('እባክዎ ስም እና የይለፍ ቃል ያስገቡ (Please enter username and password)');
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await login(username, password);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message || 'Login failed. Please try again.');
      }
    } catch (err) {
      setError('An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center overflow-hidden bg-hospital-dark font-ethiopic">
      {/* Background gradients and shapes */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-hospital-dark via-[#0a2e1d] to-[#041a10]"></div>
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-hospital-green/20 blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-hospital-gold/10 blur-[100px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="z-10 w-full max-w-md p-4">
        <div className="dark-glass-card p-8 md:p-10 shadow-2xl relative overflow-hidden">
          {/* Top highlight */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-hospital-green to-hospital-gold"></div>
          
          <div className="text-center mb-8">
            <div className="mx-auto w-20 h-20 bg-hospital-light/10 border border-hospital-green/30 rounded-2xl flex items-center justify-center mb-6 shadow-inner transform rotate-3 hover:rotate-0 transition-transform duration-300">
              <span className="text-4xl font-bold text-hospital-green">AGH</span>
            </div>
            <h1 className="text-3xl font-bold text-white mb-2 tracking-wide">
              አዳሬ ጠቅላላ ሆስፒታል
            </h1>
            <h2 className="text-sm font-medium text-hospital-gold mb-1 font-sans tracking-widest uppercase">
              Adare General Hospital
            </h2>
            <p className="text-gray-400 text-sm mt-4 pb-4 border-b border-white/10">
              የስብሰባ ደቂቃ ስርዓት<br/>
              <span className="font-sans text-xs">Digital Minute Book System</span>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg text-sm text-center animate-in fade-in slide-in-from-top-2">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5" htmlFor="username">
                የተጠቃሚ ስም / Username
              </label>
              <div className="relative">
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-hospital-green focus:border-transparent transition-all"
                  placeholder="admin"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5" htmlFor="password">
                የይለፍ ቃል / Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-hospital-green focus:border-transparent transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full relative group overflow-hidden rounded-lg mt-4"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-hospital-green to-[#0f964a] group-hover:scale-[1.02] transition-transform duration-300"></div>
              <div className="relative flex items-center justify-center px-4 py-3 text-white font-medium shadow-md">
                {isLoading ? (
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <>
                    <span className="mr-2">ግባ</span>
                    <span className="font-sans text-sm opacity-80">/ Login</span>
                  </>
                )}
              </div>
            </button>
          </form>
          
          <div className="mt-8 text-center text-xs text-gray-500 font-sans">
            &copy; {new Date().getFullYear()} Adare General Hospital. All rights reserved.
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
