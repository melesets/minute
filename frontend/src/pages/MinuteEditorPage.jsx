import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Printer, Download, Clock, MicOff, ArrowLeft } from 'lucide-react';
import MinuteHeader from '../components/minute-book/MinuteHeader';
import MinuteBody from '../components/minute-book/MinuteBody';
import ActionPlanTable from '../components/minute-book/ActionPlanTable';
import SignatureSection from '../components/minute-book/SignatureSection';
import PageNumber from '../components/minute-book/PageNumber';
import RecordingControls from '../components/speech/RecordingControls';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import api from '../services/api';

const MinuteEditorPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;

  const [meetingData, setMeetingData] = useState({
    department: '', type: '', date: new Date().toISOString().split('T')[0],
    time_start: new Date().toTimeString().slice(0, 5),
    time_end: '',
    venue: '', chairperson: '', secretary: '', participants: '',
    service_unit_id: '', meeting_type: '', meeting_type_am: '',
    chairperson_id: '', secretary_id: '', status: 'draft',
  });

  const [baseContent, setBaseContent] = useState('');
  const [actionItems, setActionItems] = useState([]);
  const [signatures, setSignatures] = useState({ chairperson: null, secretary: null });
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [meetingId, setMeetingId] = useState(id || null);
  const [units, setUnits] = useState([]);
  const [minuteEntries, setMinuteEntries] = useState([]);

  const {
    isListening, isPaused, transcript, interimTranscript,
    confidence, error: speechError, duration, audioLevel, manualMode,
    devices, selectedDeviceId, setSelectedDeviceId,
    startListening, stopListening, pauseListening, resumeListening, resetTranscript,
    simulateAmharicSpeech, addManualText, toggleManualMode
  } = useSpeechRecognition();

  // Load units
  useEffect(() => {
    const loadUnits = async () => {
      try {
        const res = await api.get('/units');
        setUnits(res.data.data || []);
      } catch (e) {}
    };
    loadUnits();
  }, []);

  // Load existing meeting
  useEffect(() => {
    if (!id) return;
    const loadMeeting = async () => {
      setLoading(true);
      try {
        const meetingRes = await api.get(`/meetings/${id}`);
        const meeting = meetingRes.data.data;

        const unitMap = {};
        units.forEach(u => { unitMap[u.id] = u.name; });

        setMeetingData({
          department: unitMap[meeting.service_unit_id] || '',
          type: meeting.meeting_type || '',
          date: meeting.date || new Date().toISOString().split('T')[0],
          time_start: meeting.time_start || '',
          time_end: meeting.time_end || '',
          venue: meeting.venue || '',
          chairperson: meeting.chairperson_id || '',
          secretary: meeting.secretary_id || '',
          participants: '',
          service_unit_id: meeting.service_unit_id || '',
          meeting_type: meeting.meeting_type || '',
          meeting_type_am: meeting.meeting_type_am || '',
          chairperson_id: meeting.chairperson_id || '',
          secretary_id: meeting.secretary_id || '',
          status: meeting.status || 'draft',
        });

        // Load minute entries
        try {
          const minutesRes = await api.get(`/minutes/meeting/${id}`);
          const entries = minutesRes.data.data || [];
          setMinuteEntries(entries);
          setBaseContent(entries.map(e => e.content).join('\n\n'));
        } catch (e) {}

        // Load action items
        try {
          const actionsRes = await api.get(`/action-items/meeting/${id}`);
          setActionItems(actionsRes.data.data || []);
        } catch (e) {}

        // Load signatures
        try {
          const sigsRes = await api.get(`/signatures/meeting/${id}`);
          const sigs = sigsRes.data.data || [];
          const sigMap = { chairperson: null, secretary: null };
          sigs.forEach(s => { sigMap[s.signature_type] = s.signature_data; });
          setSignatures(sigMap);
        } catch (e) {}

        setMeetingId(id);
      } catch (error) {
        console.error('Failed to load meeting:', error);
      } finally {
        setLoading(false);
      }
    };
    if (units.length > 0 || id) loadMeeting();
  }, [id, units.length > 0]);

  const handleContentChange = useCallback((newContent) => {
    setBaseContent(newContent);
  }, []);

  const handleStartRecording = async () => {
    await startListening();
  };

  const handleStopRecording = () => {
    stopListening();
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Find unit ID from name
      const unit = units.find(u => u.name === meetingData.department);
      const unitId = unit?.id || meetingData.service_unit_id;

      let savedMeetingId = meetingId;

      if (isNew && !meetingId) {
        // Create new meeting
        const res = await api.post('/meetings', {
          service_unit_id: unitId || null,
          meeting_type: meetingData.type || meetingData.meeting_type || 'Meeting',
          meeting_type_am: meetingData.meeting_type_am || '',
          date: meetingData.date,
          time_start: meetingData.time_start || '09:00',
          time_end: meetingData.time_end || '10:00',
          venue: meetingData.venue,
          chairperson_id: meetingData.chairperson_id || null,
          secretary_id: meetingData.secretary_id || null,
        });
        savedMeetingId = res.data.data.id;
        setMeetingId(savedMeetingId);
        window.history.replaceState(null, '', `/meetings/${savedMeetingId}`);
      } else if (meetingId) {
        // Update existing meeting
        await api.put(`/meetings/${meetingId}`, {
          meeting_type: meetingData.type || meetingData.meeting_type || 'Meeting',
          meeting_type_am: meetingData.meeting_type_am || '',
          date: meetingData.date,
          time_start: meetingData.time_start || '09:00',
          time_end: meetingData.time_end || '10:00',
          venue: meetingData.venue,
          chairperson_id: meetingData.chairperson_id || null,
          secretary_id: meetingData.secretary_id || null,
          status: meetingData.status || 'draft',
          page_number: meetingData.page_number || null,
        });
      }

      if (savedMeetingId) {
        // Save minute entries - clear and re-save
        const fullContent = [baseContent, transcript].filter(Boolean).join('\n\n');
        if (fullContent.trim()) {
          // Delete old entries
          for (const entry of minuteEntries) {
            try { await api.delete(`/minutes/${entry.id}`); } catch (e) {}
          }
          // Create new entry
          await api.post('/minutes', {
            meeting_id: savedMeetingId,
            content: fullContent,
            order_index: 0,
          });
        }

        // Save action items
        for (const item of actionItems) {
          if (item.id && typeof item.id === 'string' && item.id.length > 10) {
            // Existing item - update
            try {
              await api.put(`/action-items/${item.id}`, {
                issue: item.issue,
                issue_am: item.issue_am || '',
                decision: item.decision,
                decision_am: item.decision_am || '',
                responsible_person: item.responsible_person || '',
                responsible_person_am: item.responsible_person_am || '',
                due_date: item.due_date || null,
                status: item.status || 'pending',
                order_index: item.order_index || 0,
              });
            } catch (e) {}
          } else if (item.issue || item.decision) {
            // New item - create
            try {
              await api.post('/action-items', {
                meeting_id: savedMeetingId,
                issue: item.issue,
                issue_am: item.issue_am || '',
                decision: item.decision,
                decision_am: item.decision_am || '',
                responsible_person: item.responsible_person || '',
                responsible_person_am: item.responsible_person_am || '',
                due_date: item.due_date || null,
                status: item.status || 'pending',
                order_index: actionItems.indexOf(item),
              });
            } catch (e) {}
          }
        }
      }

      setIsSaving(false);
      setLastSaved(new Date());
    } catch (error) {
      console.error('Save failed:', error);
      setIsSaving(false);
      alert('Save failed: ' + (error.response?.data?.message || error.message));
    }
  };

  // Auto-save every 30 seconds
  useEffect(() => {
    if (isNew && !meetingId) return;
    const interval = setInterval(() => {
      if (baseContent || transcript || meetingData.department) {
        handleSave();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [baseContent, transcript, meetingData, meetingId]);

  const handlePrint = () => window.print();

  const handleDownloadPdf = async () => {
    if (!meetingId) {
      alert('Please save the meeting first');
      return;
    }
    try {
      const response = await api.get(`/meetings/${meetingId}/export/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `meeting-${meetingId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('PDF export failed:', error);
      alert('PDF export failed');
    }
  };

  const handleSign = async (role, dataUrl) => {
    setSignatures(prev => ({ ...prev, [role]: dataUrl }));
    if (meetingId) {
      try {
        await api.post('/signatures', {
          meeting_id: meetingId,
          signature_type: role,
          signature_data: dataUrl,
        });
      } catch (error) {
        console.error('Failed to save signature:', error);
      }
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-hospital-green/30 border-t-hospital-green rounded-full animate-spin"></div>
          <p className="text-sm text-gray-500 font-ethiopic">እባክዎ ይጠብቁ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative pb-32 sm:pb-36 min-h-screen">
      {/* Top Action Bar */}
      <div className="sticky top-0 z-30 flex flex-wrap justify-between items-center gap-2 mb-4 sm:mb-6 bg-white/80 backdrop-blur-xl py-2 sm:py-3 px-3 sm:px-5 rounded-2xl border border-gray-200/60 shadow-lg shadow-gray-200/20 no-print transition-all duration-300">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors shrink-0">
            <ArrowLeft className="w-4 h-4 text-gray-600" />
          </button>
          <div className="w-2 h-2 rounded-full bg-hospital-green animate-pulse shrink-0"></div>
          <span className="text-xs sm:text-sm font-semibold text-gray-700 font-ethiopic truncate">
            {isNew && !meetingId ? '✦ አዲስ ስብሰባ' : `ስብセba #${meetingId?.slice(0, 6) || '...'}`}
          </span>
          {lastSaved && (
            <span className="hidden sm:flex text-xs text-gray-400 items-center gap-1">
              <Clock className="w-3 h-3" />
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isListening && (
            <div className="flex items-center gap-1.5 mr-1 sm:mr-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full bg-red-50 border border-red-200">
              <span className="w-2 h-2 bg-red-500 rounded-full recording-pulse"></span>
              <span className="text-[10px] sm:text-xs font-mono text-red-600 font-medium">{formatTime(duration)}</span>
              {confidence > 0 && (
                <span className="text-[10px] sm:text-xs text-emerald-600 font-medium">{confidence}%</span>
              )}
            </div>
          )}
          <button onClick={handlePrint} className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all">
            <Printer className="w-4 h-4" />
            <span className="font-ethiopic">አትም</span>
          </button>
          <button onClick={handleDownloadPdf} className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all">
            <Download className="w-4 h-4" />
            <span className="font-ethiopic">PDF</span>
          </button>
          <button onClick={handleSave} disabled={isSaving}
            className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl bg-gradient-to-r from-hospital-green to-emerald-600 text-white font-medium shadow-lg shadow-emerald-200/50 transition-all disabled:opacity-60">
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="font-ethiopic">አስቀምጥ</span>
          </button>
        </div>
      </div>

      {/* Speech Error */}
      {speechError && (
        <div className="mx-auto max-w-full mb-3 sm:mb-4 px-3 sm:px-4 py-2 sm:py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2 no-print animate-slide-down">
          <MicOff className="w-4 h-4 flex-shrink-0" />
          {speechError}
        </div>
      )}

      {/* Main A4 Canvas Area */}
      <div className="flex justify-center">
        <div className="w-full max-w-[210mm] mx-auto print:max-w-none print:w-full px-0 sm:px-2">

          <div className="relative">
            <div className="absolute -bottom-1 left-2 right-2 h-4 bg-gray-300/30 rounded-b-lg blur-sm hidden sm:block"></div>
            <div className="absolute -bottom-2 left-4 right-4 h-4 bg-gray-300/20 rounded-b-lg blur-md hidden sm:block"></div>

            {/* THE PHYSICAL MINUTE BOOK PAGE */}
            <div className="minute-book-page relative bg-white rounded-t-sm shadow-xl sm:shadow-2xl shadow-gray-300/40 border border-gray-200/50 print:shadow-none print:border-none py-4 sm:py-10 px-3 sm:px-8">
              <MinuteHeader meetingData={meetingData} onChange={setMeetingData} />

              <MinuteBody
                baseContent={baseContent}
                onChange={handleContentChange}
                speechTranscript={transcript}
                interimTranscript={interimTranscript}
                isListening={isListening}
                audioLevel={audioLevel}
              />

              <ActionPlanTable actionItems={actionItems} onChange={setActionItems} />
              <SignatureSection signatures={signatures} onSign={handleSign} />
              <PageNumber page={1} totalPages={1} />
            </div>
          </div>
        </div>
      </div>

      {/* Floating Recording Controls */}
      <div className="no-print">
        <RecordingControls
          isListening={isListening}
          isPaused={isPaused}
          onStart={handleStartRecording}
          onStop={handleStopRecording}
          onPause={pauseListening}
          onResume={resumeListening}
          audioLevel={audioLevel}
          duration={duration}
          confidence={confidence}
          interimTranscript={interimTranscript}
          error={speechError}
          devices={devices}
          selectedDeviceId={selectedDeviceId}
          onSelectDevice={setSelectedDeviceId}
        />
      </div>
    </div>
  );
};

export default MinuteEditorPage;
