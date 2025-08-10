import { Link } from 'wouter';
import SearchForm from '@/components/SearchForm';
import { Plane, Hotel, Utensils, Bus, Luggage } from 'lucide-react';
import packagesData from '@/data/packages.json';

const Home = () => {
  const services = [
    { icon: Plane, name: 'FLIGHTS', link: '#', color: 'bg-irctc-blue-100 text-irctc-blue-600' },
    { icon: Hotel, name: 'HOTELS', link: '/hotels', color: 'bg-irctc-orange-100 text-irctc-orange-600' },
    { icon: Utensils, name: 'E-CATERING', link: '/meals', color: 'bg-green-100 text-green-600' },
    { icon: Bus, name: 'BUS', link: '#', color: 'bg-purple-100 text-purple-600' },
    { icon: Luggage, name: 'PACKAGES', link: '/packages', color: 'bg-yellow-100 text-yellow-600' }
  ];

  return (
    <div>
      {/* Hero Section with Search Form */}
      <SearchForm />

      {/* Services Section */}
      <section className="py-16 bg-white">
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
      </section>

      {/* Holiday Packages Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-800 mb-12">HOLIDAYS</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {packagesData.packages.map((pkg) => (
              <div key={pkg.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
                <img 
                  src={pkg.image} 
                  alt={pkg.name}
                  className="w-full h-48 object-cover"
                />
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-3">{pkg.name}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">{pkg.description}</p>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-sm text-gray-500">{pkg.duration}</span>
                    <span className="text-lg font-bold text-irctc-orange-600">
                      ₹{pkg.price.toLocaleString()}
                    </span>
                  </div>
                  <Link 
                    to="/packages"
                    className="text-irctc-orange-600 font-semibold hover:text-irctc-orange-700 transition-colors"
                  >
                    Read More →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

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
            <Link to="#" className="bg-irctc-orange-600 text-white px-4 py-2 rounded-lg hover:bg-irctc-orange-700 transition-colors">
              Train Running Status
            </Link>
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
