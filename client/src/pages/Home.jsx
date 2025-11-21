import { Link } from 'wouter';
import { useState, useEffect } from 'react';
import SearchForm from '@/components/SearchForm';
import { Plane, Hotel, Utensils, Bus, Luggage } from 'lucide-react';

const Home = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  const services = [
    { icon: Plane, name: 'FLIGHTS', link: '#', color: 'bg-irctc-blue-100 text-irctc-blue-600' },
    { icon: Hotel, name: 'HOTELS', link: '/hotels', color: 'bg-irctc-orange-100 text-irctc-orange-600' },
    { icon: Utensils, name: 'E-CATERING', link: '/meals', color: 'bg-green-100 text-green-600' },
    { icon: Bus, name: 'BUS', link: '#', color: 'bg-purple-100 text-purple-600' },
    { icon: Luggage, name: 'PACKAGES', link: '/packages', color: 'bg-yellow-100 text-yellow-600' }
  ];

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await fetch('/api/packages');
      const data = await response.json();
      
      if (response.ok) {
        setPackages(data.packages.slice(0, 4)); // Show only first 4 packages
      } else {
        console.error('Failed to fetch packages:', data.error);
      }
    } catch (error) {
      console.error('Error fetching packages:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Hero Section with Search Form */}
      <SearchForm />

      {/* Services Section */}
      {/* <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">Our Services</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            {services.map((service) => {
              const IconComponent = service.icon;
              return (
                <Link 
                  key={service.name}
                  to={service.link} 
                  className="text-center group cursor-pointer"
                >
                  <div className={`w-16 h-16 ${service.color} rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-200`}>
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-gray-800 group-hover:text-irctc-blue-600 transition-colors">
                    {service.name}
                  </h3>
                </Link>
              );
            })}
          </div>
        </div>
      </section> */}

      {/* Quick Info Section */}
      <section className="py-12 bg-irctc-blue-50">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-xl font-semibold text-irctc-blue-900 mb-4">
            INDIAN RAILWAYS - Safety, Security, Punctuality
          </h3>
          <p className="text-irctc-blue-700 mb-6">
            Customer Care Numbers: 14646 | Always download official IRCTC Rail Connect App
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <Link to="/pnr" className="bg-irctc-blue-600 text-white px-4 py-2 rounded-lg hover:bg-irctc-blue-700 transition-colors">
              Check PNR Status
            </Link>
            {/* <Link to="#" className="bg-irctc-orange-600 text-white px-4 py-2 rounded-lg hover:bg-irctc-orange-700 transition-colors">
              Train Running Status
            </Link> */}
            <Link to="/bookings" className="border border-irctc-blue-600 text-irctc-blue-600 px-4 py-2 rounded-lg hover:bg-irctc-blue-600 hover:text-white transition-colors">
              My Bookings
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
