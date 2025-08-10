import { useState } from 'react';
import { X } from 'lucide-react';

const AlertBanner = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  return (
    <div className="bg-red-600 text-white py-2 px-4 text-sm">
      <div className="container mx-auto flex justify-between items-center">
        <div className="flex-1">
          <span className="font-medium">Alert:</span> Starting July 1, 2025, only Aadhaar authenticated users will be allowed to book Tatkal Train Tickets.{' '}
          <a href="#" className="underline hover:no-underline">Authenticate now</a>
        </div>
        <button
          onClick={() => setIsVisible(false)}
          className="text-white hover:text-gray-200 ml-4"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default AlertBanner;
