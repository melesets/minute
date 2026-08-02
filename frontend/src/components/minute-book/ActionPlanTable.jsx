import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

const statusColors = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  in_progress: 'bg-blue-100 text-blue-700 border-blue-200',
  completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  overdue: 'bg-red-100 text-red-700 border-red-200',
};

const statusLabels = {
  pending: 'በመጠባበቅ',
  in_progress: 'በሂደት ላይ',
  completed: 'ተጠናቋል',
  overdue: 'ያለፈበት',
};

const ActionPlanTable = ({ actionItems = [], onChange }) => {
  const addRow = () => {
    onChange([...actionItems, {
      id: Date.now(),
      issue: '', issue_am: '',
      decision: '', decision_am: '',
      responsible_person: '', responsible_person_am: '',
      due_date: '',
      status: 'pending',
    }]);
  };

  const updateRow = (index, field, value) => {
    const updated = [...actionItems];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const removeRow = (index) => {
    onChange(actionItems.filter((_, i) => i !== index));
  };

  return (
    <div className="mb-6 sm:mb-8">
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h3 className="font-bold text-hospital-dark font-ethiopic text-base sm:text-lg">
          <span className="inline-block border-b-2 border-hospital-dark/30 pb-1">የድርጊት መርሃ ግብር</span>
          <span className="block text-[10px] sm:text-xs font-normal text-gray-500 mt-1 font-sans tracking-wide">ACTION PLAN</span>
        </h3>
        <button onClick={addRow}
          className="no-print flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs rounded-lg bg-hospital-green/10 text-hospital-green hover:bg-hospital-green/20 font-medium transition-all">
          <Plus className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
          <span className="font-ethiopic">ጨምር</span>
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
              <th className="px-3 py-2.5 text-left font-semibold text-gray-700 font-ethiopic border-b border-gray-200 w-8">ተ.ቁ</th>
              <th className="px-3 py-2.5 text-left font-semibold text-gray-700 font-ethiopic border-b border-gray-200">ጉዳይ<br/><span className="text-[10px] font-normal text-gray-400 font-sans">Issue</span></th>
              <th className="px-3 py-2.5 text-left font-semibold text-gray-700 font-ethiopic border-b border-gray-200">ውሳኔ<br/><span className="text-[10px] font-normal text-gray-400 font-sans">Decision</span></th>
              <th className="px-3 py-2.5 text-left font-semibold text-gray-700 font-ethiopic border-b border-gray-200">ተጠያቂ<br/><span className="text-[10px] font-normal text-gray-400 font-sans">Responsible</span></th>
              <th className="px-3 py-2.5 text-left font-semibold text-gray-700 font-ethiopic border-b border-gray-200 w-28">ቀን<br/><span className="text-[10px] font-normal text-gray-400 font-sans">Due Date</span></th>
              <th className="px-3 py-2.5 text-left font-semibold text-gray-700 font-ethiopic border-b border-gray-200 w-28">ሁኔታ<br/><span className="text-[10px] font-normal text-gray-400 font-sans">Status</span></th>
              <th className="px-3 py-2.5 border-b border-gray-200 w-10 no-print"></th>
            </tr>
          </thead>
          <tbody>
            {actionItems.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-gray-400 text-sm font-ethiopic">
                  ምንም የድርጊት ዕቅድ አልተጨመረም (No action items added yet)
                </td>
              </tr>
            ) : (
              actionItems.map((item, index) => (
                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                  <td className="px-3 py-2 text-gray-500 font-mono text-xs">{index + 1}</td>
                  <td className="px-2 py-1">
                    <input type="text" value={item.issue} onChange={(e) => updateRow(index, 'issue', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-gray-300 focus:border-hospital-green outline-none font-ethiopic" placeholder="ጉዳይ..." />
                  </td>
                  <td className="px-2 py-1">
                    <input type="text" value={item.decision} onChange={(e) => updateRow(index, 'decision', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-gray-300 focus:border-hospital-green outline-none font-ethiopic" placeholder="ውሳኔ..." />
                  </td>
                  <td className="px-2 py-1">
                    <input type="text" value={item.responsible_person} onChange={(e) => updateRow(index, 'responsible_person', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-gray-300 focus:border-hospital-green outline-none font-ethiopic" placeholder="ተጠያቂ..." />
                  </td>
                  <td className="px-2 py-1">
                    <input type="date" value={item.due_date} onChange={(e) => updateRow(index, 'due_date', e.target.value)}
                      className="w-full px-2 py-1.5 text-sm bg-transparent border-b border-transparent hover:border-gray-300 focus:border-hospital-green outline-none" />
                  </td>
                  <td className="px-2 py-1">
                    <select value={item.status} onChange={(e) => updateRow(index, 'status', e.target.value)}
                      className={`w-full px-2 py-1 text-xs rounded-full border font-medium font-ethiopic ${statusColors[item.status]} outline-none cursor-pointer`}>
                      {Object.entries(statusLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1 no-print">
                    <button onClick={() => removeRow(index)} className="p-1 text-gray-400 hover:text-red-500 transition-colors rounded-md hover:bg-red-50">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {actionItems.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-sm font-ethiopic rounded-xl border border-gray-200">
            ምንም የድርጊት ዕቅድ አልተጨመረም
          </div>
        ) : (
          actionItems.map((item, index) => (
            <div key={item.id} className="bg-gray-50 rounded-xl p-3 border border-gray-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-500">#{index + 1}</span>
                <button onClick={() => removeRow(index)} className="p-1 text-gray-400 hover:text-red-500 rounded-md hover:bg-red-50">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div>
                <label className="text-[10px] text-gray-500 font-ethiopic">ጉዳይ / Issue</label>
                <input type="text" value={item.issue} onChange={(e) => updateRow(index, 'issue', e.target.value)}
                  className="w-full px-2 py-1.5 text-sm bg-white border border-gray-200 rounded-lg focus:border-hospital-green outline-none font-ethiopic" placeholder="ጉዳይ..." />
              </div>
              <div>
                <label className="text-[10px] text-gray-500 font-ethiopic">ውሳኔ / Decision</label>
                <input type="text" value={item.decision} onChange={(e) => updateRow(index, 'decision', e.target.value)}
                  className="w-full px-2 py-1.5 text-sm bg-white border border-gray-200 rounded-lg focus:border-hospital-green outline-none font-ethiopic" placeholder="ውሳኔ..." />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-gray-500 font-ethiopic">ተጠያቂ</label>
                  <input type="text" value={item.responsible_person} onChange={(e) => updateRow(index, 'responsible_person', e.target.value)}
                    className="w-full px-2 py-1.5 text-sm bg-white border border-gray-200 rounded-lg focus:border-hospital-green outline-none font-ethiopic" placeholder="ተጠያቂ..." />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500">ቀን / Due</label>
                  <input type="date" value={item.due_date} onChange={(e) => updateRow(index, 'due_date', e.target.value)}
                    className="w-full px-2 py-1.5 text-sm bg-white border border-gray-200 rounded-lg focus:border-hospital-green outline-none" />
                </div>
              </div>
              <select value={item.status} onChange={(e) => updateRow(index, 'status', e.target.value)}
                className={`w-full px-2 py-1 text-xs rounded-full border font-medium font-ethiopic ${statusColors[item.status]} outline-none cursor-pointer`}>
                {Object.entries(statusLabels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ActionPlanTable;
