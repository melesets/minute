import React, { useState } from 'react';
import { PenTool } from 'lucide-react';
import SignaturePadModal from '../SignaturePad';

const SignatureSection = ({ signatures, onSign, readOnly = false }) => {
  const [activeSigner, setActiveSigner] = useState(null);

  const handleSignClick = (role) => {
    if (readOnly) return;
    setActiveSigner(role);
  };

  const handleSaveSignature = (dataUrl) => {
    onSign(activeSigner, dataUrl);
    setActiveSigner(null);
  };

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 md:gap-12 mt-8 sm:mt-12 mb-6 sm:mb-8 font-ethiopic">
        {/* Chairperson Signature Block */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[250px] border-b-2 border-gray-400 min-h-[60px] sm:min-h-[80px] flex items-end justify-center relative mb-2">
            {signatures?.chairperson ? (
              <img src={signatures.chairperson} alt="Chairperson Signature" className="max-h-[50px] sm:max-h-[70px] mb-1" />
            ) : (
              !readOnly && (
                <button 
                  onClick={() => handleSignClick('chairperson')}
                  className="absolute inset-0 flex items-center justify-center text-gray-400 hover:text-hospital-green hover:bg-gray-50/50 rounded transition-colors no-print group"
                >
                  <div className="flex flex-col items-center">
                    <PenTool className="w-5 h-5 sm:w-6 sm:h-6 mb-1 opacity-50 group-hover:opacity-100" />
                    <span className="text-[10px] sm:text-xs">ፊርማ ለማስገባት ይጫኑ</span>
                  </div>
                </button>
              )
            )}
          </div>
          <p className="font-bold text-center text-sm sm:text-base">
            ሰብሳቢ ፊርማ<br/>
            <span className="text-[10px] sm:text-xs font-sans font-normal text-gray-500">Chairperson Signature</span>
          </p>
        </div>

        {/* Secretary Signature Block */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[250px] border-b-2 border-gray-400 min-h-[60px] sm:min-h-[80px] flex items-end justify-center relative mb-2">
            {signatures?.secretary ? (
              <img src={signatures.secretary} alt="Secretary Signature" className="max-h-[50px] sm:max-h-[70px] mb-1" />
            ) : (
              !readOnly && (
                <button 
                  onClick={() => handleSignClick('secretary')}
                  className="absolute inset-0 flex items-center justify-center text-gray-400 hover:text-hospital-green hover:bg-gray-50/50 rounded transition-colors no-print group"
                >
                  <div className="flex flex-col items-center">
                    <PenTool className="w-5 h-5 sm:w-6 sm:h-6 mb-1 opacity-50 group-hover:opacity-100" />
                    <span className="text-[10px] sm:text-xs">ፊርማ ለማስገባት ይጫኑ</span>
                  </div>
                </button>
              )
            )}
          </div>
          <p className="font-bold text-center text-sm sm:text-base">
            ጸሐፊ ፊርማ<br/>
            <span className="text-[10px] sm:text-xs font-sans font-normal text-gray-500">Secretary Signature</span>
          </p>
        </div>
      </div>

      {activeSigner && (
        <SignaturePadModal 
          isOpen={!!activeSigner}
          onClose={() => setActiveSigner(null)}
          onSave={handleSaveSignature}
          title={activeSigner === 'chairperson' ? 'ሰብሳቢ ፊርማ / Chairperson Signature' : 'ጸሐፊ ፊርማ / Secretary Signature'}
        />
      )}
    </>
  );
};

export default SignatureSection;
