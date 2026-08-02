import React, { useState, useEffect } from 'react';
import { Users, Building2, Settings, ShieldCheck, Edit2, Trash2, Plus, X, Save } from 'lucide-react';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import api from '../services/api';

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showUnitModal, setShowUnitModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingUnit, setEditingUnit] = useState(null);
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', full_name: '', full_name_am: '', role: 'viewer', service_unit_id: '' });
  const [unitForm, setUnitForm] = useState({ name: '', name_am: '', abbreviation: '', meeting_frequency: 'weekly' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, unitsRes] = await Promise.allSettled([
        api.get('/users'),
        api.get('/units'),
      ]);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data.data || []);
      if (unitsRes.status === 'fulfilled') setUnits(unitsRes.value.data.data || []);
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const unitMap = {};
  units.forEach(u => { unitMap[u.id] = u.name; });

  const handleCreateUser = async () => {
    setSaving(true);
    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, {
          full_name: userForm.full_name,
          full_name_am: userForm.full_name_am,
          role: userForm.role,
          service_unit_id: userForm.service_unit_id || null,
          is_active: true,
        });
      } else {
        await api.post('/users', userForm);
      }
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({ username: '', email: '', password: '', full_name: '', full_name_am: '', role: 'viewer', service_unit_id: '' });
      fetchData();
    } catch (error) {
      console.error('Failed to save user:', error);
      alert(error.response?.data?.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to deactivate this user?')) return;
    try {
      await api.delete(`/users/${userId}`);
      fetchData();
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  };

  const handleCreateUnit = async () => {
    setSaving(true);
    try {
      if (editingUnit) {
        await api.put(`/units/${editingUnit.id}`, { ...unitForm, is_active: true });
      } else {
        await api.post('/units', unitForm);
      }
      setShowUnitModal(false);
      setEditingUnit(null);
      setUnitForm({ name: '', name_am: '', abbreviation: '', meeting_frequency: 'weekly' });
      fetchData();
    } catch (error) {
      console.error('Failed to save unit:', error);
      alert(error.response?.data?.message || 'Failed to save unit');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUnit = async (unitId) => {
    if (!confirm('Are you sure you want to deactivate this unit?')) return;
    try {
      await api.delete(`/units/${unitId}`);
      fetchData();
    } catch (error) {
      console.error('Failed to delete unit:', error);
    }
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setUserForm({
      username: u.username,
      email: u.email,
      password: '',
      full_name: u.full_name,
      full_name_am: u.full_name_am || '',
      role: u.role,
      service_unit_id: u.service_unit_id || '',
    });
    setShowUserModal(true);
  };

  const openEditUnit = (u) => {
    setEditingUnit(u);
    setUnitForm({
      name: u.name,
      name_am: u.name_am || '',
      abbreviation: u.abbreviation || '',
      meeting_frequency: u.meeting_frequency || 'weekly',
    });
    setShowUnitModal(true);
  };

  const tabs = [
    { id: 'users', label: 'ተጠቃሚዎች (Users)', icon: Users },
    { id: 'units', label: 'ክፍሎች (Service Units)', icon: Building2 },
    { id: 'settings', label: 'ቅንብሮች (Settings)', icon: Settings },
  ];

  return (
    <div className="font-ethiopic max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-hospital-dark">የስርዓት አስተዳደር</h1>
          <p className="text-xs sm:text-sm text-gray-500 font-sans">System Administration</p>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-white/50 px-1 sm:px-2 pt-2 overflow-x-auto no-scrollbar">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-6 py-2.5 sm:py-3 border-b-2 transition-colors font-medium text-xs sm:text-sm whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-hospital-green text-hospital-green bg-white rounded-t-lg'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-white/30'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-3 sm:p-6">
          {loading ? (
            <div className="p-8 sm:p-12 text-center text-gray-400">
              <div className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin mx-auto mb-2"></div>
              <span className="text-xs sm:text-sm">Loading...</span>
            </div>
          ) : (
            <>
              {activeTab === 'users' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex justify-between items-center mb-4 sm:mb-6">
                    <h2 className="text-sm sm:text-lg font-bold text-gray-800">ተጠቃሚዎች</h2>
                    <Button size="sm" onClick={() => { setEditingUser(null); setUserForm({ username: '', email: '', password: '', full_name: '', full_name_am: '', role: 'viewer', service_unit_id: '' }); setShowUserModal(true); }} className="text-[10px] sm:text-sm">
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1" /> አዲስ
                    </Button>
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto bg-white rounded-lg border border-gray-200">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ስም / Name</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ሚና / Role</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ክፍል / Unit</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ሁኔታ / Status</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">ድርጊት</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {users.map(u => (
                          <tr key={u.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="font-medium text-gray-900">{u.full_name}</div>
                              <div className="text-xs text-gray-500 font-sans">{u.username}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 font-sans">
                                <ShieldCheck className="w-3 h-3 mr-1" />
                                {u.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{unitMap[u.service_unit_id] || '-'}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${u.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {u.is_active ? 'ንቁ' : 'የታገደ'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button onClick={() => openEditUser(u)} className="text-blue-600 hover:text-blue-900 mr-3"><Edit2 className="w-4 h-4" /></button>
                              <button onClick={() => handleDeleteUser(u.id)} className="text-red-600 hover:text-red-900"><Trash2 className="w-4 h-4" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-2">
                    {users.map(u => (
                      <div key={u.id} className="bg-white rounded-xl p-3 border border-gray-200 shadow-sm">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0">
                            <div className="font-medium text-gray-900 text-sm truncate">{u.full_name}</div>
                            <div className="text-[10px] text-gray-500 font-sans">{u.username}</div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <button onClick={() => openEditUser(u)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-3.5 h-3.5" /></button>
                            <button onClick={() => handleDeleteUser(u.id)} className="p-1 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-800 font-sans">
                            <ShieldCheck className="w-2.5 h-2.5 mr-0.5" />
                            {u.role}
                          </span>
                          <span className="text-[10px] text-gray-500">{unitMap[u.service_unit_id] || '-'}</span>
                          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${u.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'units' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex justify-between items-center mb-4 sm:mb-6">
                    <h2 className="text-sm sm:text-lg font-bold text-gray-800">ክፍሎች</h2>
                    <Button size="sm" onClick={() => { setEditingUnit(null); setUnitForm({ name: '', name_am: '', abbreviation: '', meeting_frequency: 'weekly' }); setShowUnitModal(true); }} className="text-[10px] sm:text-sm">
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1" /> አዲስ
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {units.map(unit => (
                      <div key={unit.id} className="border border-gray-200 rounded-xl p-3 sm:p-5 bg-white hover:border-hospital-green hover:shadow-md transition-all">
                        <div className="flex justify-between items-start mb-3 sm:mb-4">
                          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-hospital-light text-hospital-green rounded-lg flex items-center justify-center">
                            <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
                          </div>
                          <div className="flex space-x-1.5 sm:space-x-2">
                            <button onClick={() => openEditUnit(unit)} className="text-gray-400 hover:text-blue-600"><Edit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></button>
                            <button onClick={() => handleDeleteUnit(unit.id)} className="text-gray-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></button>
                          </div>
                        </div>
                        <h3 className="font-bold text-sm sm:text-lg text-gray-900 mb-0.5 sm:mb-1">{unit.name}</h3>
                        {unit.name_am && <p className="text-xs sm:text-sm text-gray-500 font-ethiopic mb-0.5 sm:mb-1">{unit.name_am}</p>}
                        <p className="text-[10px] sm:text-xs text-gray-400 font-sans">{unit.abbreviation} | {unit.meeting_frequency}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="max-w-2xl space-y-6 sm:space-y-8">
                  <div>
                    <h2 className="text-sm sm:text-lg font-bold text-gray-800 mb-3 sm:mb-4">አጠቃላይ ቅንብሮች</h2>
                    <div className="space-y-3 sm:space-y-4 bg-white p-3 sm:p-5 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900 text-xs sm:text-sm">የድምጽ ትርጉም</p>
                          <p className="text-[10px] sm:text-sm text-gray-500 font-sans">Real-time Amharic transcription</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" value="" className="sr-only peer" defaultChecked />
                          <div className="w-9 h-5 sm:w-11 sm:h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 sm:after:h-5 sm:after:w-5 after:transition-all peer-checked:bg-hospital-green"></div>
                        </label>
                      </div>

                      <div className="pt-3 sm:pt-4 border-t border-gray-100">
                        <p className="font-medium text-gray-900 mb-1.5 sm:mb-2 text-xs sm:text-sm">ራስ-ሰር ማስቀመጥ</p>
                        <select className="bg-gray-50 border border-gray-300 text-gray-900 text-xs sm:text-sm rounded-lg focus:ring-hospital-green focus:border-hospital-green block w-full p-2 sm:p-2.5 font-sans">
                          <option value="30">Every 30 seconds</option>
                          <option value="60">Every 1 minute</option>
                          <option value="300">Every 5 minutes</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* User Modal */}
      <Modal isOpen={showUserModal} onClose={() => { setShowUserModal(false); setEditingUser(null); }}>
        <div className="p-4 sm:p-6">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <h2 className="text-base sm:text-lg font-bold text-gray-800 font-ethiopic">{editingUser ? 'ተጠቃМИ ያስተካክሉ' : 'አዲስ ተጠቃሚ'}</h2>
            <button onClick={() => { setShowUserModal(false); setEditingUser(null); }} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="space-y-3 sm:space-y-4">
            {!editingUser && (
              <>
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Username</label>
                  <input type="text" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm" />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm" />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Password</label>
                  <input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm" />
                </div>
              </>
            )}
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Full Name (English)</label>
              <input type="text" value={userForm.full_name} onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm" />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Full Name (Amharic)</label>
              <input type="text" value={userForm.full_name_am} onChange={(e) => setUserForm({ ...userForm, full_name_am: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm font-ethiopic" />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Role</label>
              <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm">
                <option value="admin">Admin</option>
                <option value="unit_head">Unit Head</option>
                <option value="secretary">Secretary</option>
                <option value="viewer">Viewer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Service Unit</label>
              <select value={userForm.service_unit_id} onChange={(e) => setUserForm({ ...userForm, service_unit_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm">
                <option value="">None</option>
                {units.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 sm:gap-3 pt-4">
              <Button variant="secondary" onClick={() => { setShowUserModal(false); setEditingUser(null); }} className="text-xs sm:text-sm">Cancel</Button>
              <Button onClick={handleCreateUser} isLoading={saving} className="text-xs sm:text-sm">
                <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" /> {editingUser ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Unit Modal */}
      <Modal isOpen={showUnitModal} onClose={() => { setShowUnitModal(false); setEditingUnit(null); }}>
        <div className="p-4 sm:p-6">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <h2 className="text-base sm:text-lg font-bold text-gray-800 font-ethiopic">{editingUnit ? 'ክፍል ያስተካክሉ' : 'አዲስ ክፍል'}</h2>
            <button onClick={() => { setShowUnitModal(false); setEditingUnit(null); }} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="space-y-3 sm:space-y-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Name (English)</label>
              <input type="text" value={unitForm.name} onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm" />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Name (Amharic)</label>
              <input type="text" value={unitForm.name_am} onChange={(e) => setUnitForm({ ...unitForm, name_am: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm font-ethiopic" />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Abbreviation</label>
              <input type="text" value={unitForm.abbreviation} onChange={(e) => setUnitForm({ ...unitForm, abbreviation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm" />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Meeting Frequency</label>
              <select value={unitForm.meeting_frequency} onChange={(e) => setUnitForm({ ...unitForm, meeting_frequency: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-hospital-green focus:border-hospital-green text-sm">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 sm:gap-3 pt-4">
              <Button variant="secondary" onClick={() => { setShowUnitModal(false); setEditingUnit(null); }} className="text-xs sm:text-sm">Cancel</Button>
              <Button onClick={handleCreateUnit} isLoading={saving} className="text-xs sm:text-sm">
                <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" /> {editingUnit ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminPage;
