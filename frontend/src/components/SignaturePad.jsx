import React, { useRef, useState, useEffect } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { X, Check, Trash2, Upload } from 'lucide-react';

const SignaturePadModal = ({ isOpen, onClose, onSave, title = "Signature" }) => {
  const sigCanvas = useRef({});
  const [penColor, setPenColor] = useState('black');
  const [isEmpty, setIsEmpty] = useState(true);

  // Reset when opened
  useEffect(() => {
    if (isOpen) {
      setIsEmpty(true);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClear = () => {
    sigCanvas.current.clear();
    setIsEmpty(true);
  };

  const handleSave = () => {
    if (sigCanvas.current.isEmpty()) {
      alert('እባክዎ ፊርማዎን ያስገቡ (Please provide a signature)');
      return;
    }
    const dataUrl = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
    onSave(dataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <h3 className="font-bold text-hospital-dark font-ethiopic">{title}</h3>
          <button 
            onClick={onClose}
            className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Canvas Area */}
        <div className="p-6 bg-[#FFFEF5]">
          <div className="border-2 border-dashed border-gray-300 rounded-lg bg-white relative">
            <SignatureCanvas 
              ref={sigCanvas}
              penColor={penColor}
              canvasProps={{
                className: "w-full h-48 cursor-crosshair",
              }}
              onEnd={() => setIsEmpty(false)}
            />
            {isEmpty && (
              <div className="absolute inset-0 flex items-center justify-center text-gray-300 pointer-events-none">
                እዚህ ላይ ይፈርሙ (Sign here)
              </div>
            )}
            
            {/* Color picker */}
            <div className="absolute top-2 right-2 flex space-x-2">
              <button onClick={() => setPenColor('black')} className={`w-6 h-6 rounded-full bg-black border-2 ${penColor === 'black' ? 'border-hospital-green shadow-md scale-110' : 'border-transparent'}`} />
              <button onClick={() => setPenColor('#0D7C3D')} className={`w-6 h-6 rounded-full bg-[#0D7C3D] border-2 ${penColor === '#0D7C3D' ? 'border-hospital-green shadow-md scale-110' : 'border-transparent'}`} />
              <button onClick={() => setPenColor('#1e3a8a')} className={`w-6 h-6 rounded-full bg-blue-900 border-2 ${penColor === '#1e3a8a' ? 'border-hospital-green shadow-md scale-110' : 'border-transparent'}`} />
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleClear}
              className="flex items-center space-x-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>አጽዳ / Clear</span>
            </button>
            <button 
              className="flex items-center space-x-1 px-3 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-md transition-colors"
              title="Upload image (not implemented)"
            >
              <Upload className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex space-x-3">
            <button 
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              ሰርዝ / Cancel
            </button>
            <button 
              onClick={handleSave}
              className="flex items-center space-x-1 px-4 py-2 text-sm font-medium text-white bg-hospital-green rounded-md hover:bg-green-700 transition-colors shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>አስቀምጥ / Save</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SignaturePadModal;
