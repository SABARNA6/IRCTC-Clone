import { eq, ilike } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { stations } from '../../shared/schema';
import { readFileSync } from 'fs';
import { join } from 'path';

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');
const db = drizzle(client);

// Load JSON data as fallback
const loadJsonData = (filename: string) => {
  try {
    const filePath = join(process.cwd(), 'client', 'src', 'data', filename);
    return JSON.parse(readFileSync(filePath, 'utf-8'));
  } catch (error) {
    console.error(`Error loading ${filename}:`, error);
    return [];
  }
};

export class StationService {
  // Get all stations
  static async getAllStations() {
    try {
      const dbStations = await db.select().from(stations);
      if (dbStations.length > 0) {
        return dbStations;
      }
      // Fallback to JSON data
      return loadJsonData('stations.json');
    } catch (error) {
      console.error('Error fetching stations from DB, using JSON fallback:', error);
      return loadJsonData('stations.json');
    }
  }

  // Search stations by name or code
  static async searchStations(query: string) {
    try {
      const dbStations = await db
        .select()
        .from(stations)
        .where(
          ilike(stations.stationName, `%${query}%`)
        )
        .limit(10);
      
      if (dbStations.length > 0) {
        return dbStations;
      }
      
      // Fallback to JSON search
      const jsonStations = loadJsonData('stations.json');
      return jsonStations.filter((station: any) => 
        station.name?.toLowerCase().includes(query.toLowerCase()) ||
        station.code?.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 10);
    } catch (error) {
      console.error('Error searching stations from DB, using JSON fallback:', error);
      const jsonStations = loadJsonData('stations.json');
      return jsonStations.filter((station: any) => 
        station.name?.toLowerCase().includes(query.toLowerCase()) ||
        station.code?.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 10);
    }
  }

  // Get station by code
  static async getStationByCode(code: string) {
    try {
      const result = await db
        .select()
        .from(stations)
        .where(eq(stations.stationCode, code))
        .limit(1);
      
      if (result.length > 0) {
        return result;
      }
      
      // Fallback to JSON
      const jsonStations = loadJsonData('stations.json');
      return jsonStations.filter((station: any) => station.code === code);
    } catch (error) {
      console.error('Error fetching station by code from DB, using JSON fallback:', error);
      const jsonStations = loadJsonData('stations.json');
      return jsonStations.filter((station: any) => station.code === code);
    }
  }

  // Get station by ID
  static async getStationById(id: string) {
    try {
      const result = await db
        .select()
        .from(stations)
        .where(eq(stations.stationID, parseInt(id)))
        .limit(1);
      
      if (result.length > 0) {
        return result;
      }
      
      // Fallback to JSON
      const jsonStations = loadJsonData('stations.json');
      return jsonStations.filter((station: any) => station.id === id);
    } catch (error) {
      console.error('Error fetching station by ID from DB, using JSON fallback:', error);
      const jsonStations = loadJsonData('stations.json');
      return jsonStations.filter((station: any) => station.id === id);
    }
  }

  // Create station
  static async createStation(stationData: any) {
    try {
      return await db.insert(stations).values(stationData).returning();
    } catch (error) {
      console.error('Error creating station:', error);
      throw error;
    }
  }

  // Delete station
  static async deleteStation(id: string) {
    try {
      return await db
        .update(stations)
        .set({ isActive: false })
        .where(eq(stations.stationID, parseInt(id)));
    } catch (error) {
      console.error('Error deleting station:', error);
      throw error;
    }
  }
}