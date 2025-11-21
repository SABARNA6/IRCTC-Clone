import { readFileSync } from 'fs';
import { join } from 'path';

// Load JSON data as fallback since we don't have these tables in the database yet
const loadJsonData = (filename: string) => {
  try {
    const filePath = join(process.cwd(), 'client', 'src', 'data', filename);
    return JSON.parse(readFileSync(filePath, 'utf-8'));
  } catch (error) {
    console.error(`Error loading ${filename}:`, error);
    return [];
  }
};

export class HotelService {
  static async getAllHotels() {
    try {
      return loadJsonData('hotels.json');
    } catch (error) {
      console.error('Error fetching hotels:', error);
      return [];
    }
  }

  static async getHotelsByCity(city: string) {
    try {
      const hotels = loadJsonData('hotels.json');
      return hotels.filter((hotel: any) => 
        hotel.city?.toLowerCase().includes(city.toLowerCase())
      );
    } catch (error) {
      console.error('Error fetching hotels by city:', error);
      return [];
    }
  }

  static async getHotelById(id: string) {
    try {
      const hotels = loadJsonData('hotels.json');
      return hotels.filter((hotel: any) => hotel.id === id);
    } catch (error) {
      console.error('Error fetching hotel by ID:', error);
      return [];
    }
  }

  static async createHotel(hotelData: any) {
    // For now, just return the data since we're not persisting to database
    return [hotelData];
  }

  static async searchHotelsWithAvailability(params: {
    city: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    rooms: number;
  }) {
    try {
      const hotels = loadJsonData('hotels.json');
      return hotels.filter((hotel: any) => 
        hotel.city?.toLowerCase().includes(params.city.toLowerCase()) &&
        hotel.availableRooms >= params.rooms
      );
    } catch (error) {
      console.error('Error searching hotels with availability:', error);
      return [];
    }
  }

  static async getAvailableCities() {
    try {
      const hotels = loadJsonData('hotels.json');
      const citySet = new Set(hotels.map((hotel: any) => hotel.city));
      const cities = Array.from(citySet);
      return cities.filter(city => city); // Remove null/undefined cities
    } catch (error) {
      console.error('Error fetching available cities:', error);
      return [];
    }
  }

  static async getAllRoomTypes() {
    try {
      // Return common room types
      return [
        { id: 1, name: 'Standard Room', description: 'Basic accommodation' },
        { id: 2, name: 'Deluxe Room', description: 'Enhanced comfort and amenities' },
        { id: 3, name: 'Suite', description: 'Spacious luxury accommodation' },
        { id: 4, name: 'Executive Room', description: 'Business-class accommodation' }
      ];
    } catch (error) {
      console.error('Error fetching room types:', error);
      return [];
    }
  }

  static async createHotelBooking(bookingData: any) {
    try {
      // For now, just return the booking data with a generated ID
      return {
        ...bookingData,
        bookingId: `HB${Date.now()}`,
        status: 'confirmed',
        createdAt: new Date()
      };
    } catch (error) {
      console.error('Error creating hotel booking:', error);
      throw error;
    }
  }
}

export class MealService {
  static async getAllMeals() {
    try {
      return loadJsonData('meals.json');
    } catch (error) {
      console.error('Error fetching meals:', error);
      return [];
    }
  }

  static async getMealsByCategory(category: string) {
    try {
      const meals = loadJsonData('meals.json');
      return meals.filter((meal: any) => 
        meal.category?.toLowerCase() === category.toLowerCase()
      );
    } catch (error) {
      console.error('Error fetching meals by category:', error);
      return [];
    }
  }

  static async getMealById(id: string) {
    try {
      const meals = loadJsonData('meals.json');
      return meals.filter((meal: any) => meal.id === id);
    } catch (error) {
      console.error('Error fetching meal by ID:', error);
      return [];
    }
  }

  static async createMeal(mealData: any) {
    // For now, just return the data since we're not persisting to database
    return [mealData];
  }

  static async getMealCategories() {
    try {
      const meals = loadJsonData('meals.json');
      const categorySet = new Set(meals.map((meal: any) => meal.category));
      const categories = Array.from(categorySet);
      return categories.filter(category => category); // Remove null/undefined categories
    } catch (error) {
      console.error('Error fetching meal categories:', error);
      return [];
    }
  }

  static async createMealOrder(orderData: any) {
    try {
      // For now, just return the order data with a generated ID
      return {
        ...orderData,
        orderId: `MO${Date.now()}`,
        status: 'confirmed',
        createdAt: new Date()
      };
    } catch (error) {
      console.error('Error creating meal order:', error);
      throw error;
    }
  }
}

export class PackageService {
  static async getAllPackages() {
    try {
      const data = loadJsonData('packages.json');
      return data.packages || [];
    } catch (error) {
      console.error('Error fetching packages:', error);
      return [];
    }
  }

  static async getPackageById(id: string) {
    try {
      const packages = loadJsonData('packages.json');
      return packages.filter((pkg: any) => pkg.id === id);
    } catch (error) {
      console.error('Error fetching package by ID:', error);
      return [];
    }
  }

  static async createPackage(packageData: any) {
    // For now, just return the data since we're not persisting to database
    return [packageData];
  }
}