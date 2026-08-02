import React from 'react';

const PageNumber = ({ page = 1, totalPages = 1 }) => {
  return (
    <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm font-ethiopic text-gray-500 print:fixed print:bottom-4 print:left-0 print:right-0 print:border-none">
      ገጽ {page} ከ {totalPages} / Page {page} of {totalPages}
    </div>
  );
};

export default PageNumber;
