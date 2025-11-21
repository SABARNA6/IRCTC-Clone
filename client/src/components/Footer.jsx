import { Link } from 'wouter';
import { Facebook, Twitter, Instagram, Youtube } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-irctc-blue-900 text-white py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/pnr" className="hover:text-irctc-orange-400 transition-colors">
                  PNR Status
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  Train Status
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-irctc-orange-400 transition-colors">
                  Booking History
                </Link>
              </li>
              {/* <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  Refund Status
                </Link>
              </li> */}
            </ul>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Services</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-irctc-orange-400 transition-colors">
                  Train Booking
                </Link>
              </li>
              {/* <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  Flight Booking
                </Link>
              </li>
              <li>
                <Link to="/hotels" className="hover:text-irctc-orange-400 transition-colors">
                  Hotel Booking
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-irctc-orange-400 transition-colors">
                  Holiday Packages
                </Link>
              </li> */}
            </ul>
          </div>
          
          {/* <div>
            <h3 className="text-lg font-semibold mb-4">Support</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  Help & Support
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  Customer Care: 14646
                </Link>
              </li>
              <li>
                <Link to="#" className="hover:text-irctc-orange-400 transition-colors">
                  FAQ
                </Link>
              </li>
            </ul>
          </div> */}
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Connect With Us</h3>
            <div className="flex space-x-4 mb-4">
              <a
                href="https://www.facebook.com/IRCTCofficial/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="IRCTC on Facebook"
                className="text-white hover:text-irctc-orange-400 transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="https://twitter.com/IRCTCofficial"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="IRCTC on Twitter"
                className="text-white hover:text-irctc-orange-400 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="https://instagram.com/irctc.official?igshid=yyg5byow704l"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="IRCTC on Instagram"
                className="text-white hover:text-irctc-orange-400 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://www.youtube.com/c/IRCTCOFFICIAL"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="IRCTC on YouTube"
                className="text-white hover:text-irctc-orange-400 transition-colors"
              >
                <Youtube className="w-5 h-5" />
              </a>
            </div>
            <p className="text-sm">Download our mobile app</p>
          </div>
        </div>
        
        <div className="border-t border-irctc-blue-700 mt-8 pt-8 text-center text-sm">
          <p>&copy; 2025 - www.irctc.co.in. All Rights Reserved</p>
          <p className="mt-2">Designed as a clone BY Team C22</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
