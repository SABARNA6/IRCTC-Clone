import { eq, and, ilike, sql, asc } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { trains, trainClasses, stations, routes, trainSchedules } from '../../shared/schema';

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');
const db = drizzle(client);

export class TrainService {
  // Get all trains
  static async getAllTrains() {
    try {
      return await db
        .select({
          trainID: trains.trainID,
          trainNumber: trains.trainNumber,
          trainName: trains.trainName,
          maxSpeed: trains.maxSpeed,
          totalCoaches: trains.totalCoaches,
          isActive: trains.isActive,
          operatingDays: trains.operatingDays,
        })
        .from(trains)
        .where(eq(trains.isActive, true));
    } catch (error) {
      console.error('Error fetching trains:', error);
      return [];
    }
  }

  // Search trains - now with schedule information
  static async searchTrains(from: string, to: string, date?: string) {
    try {
      // Get trains with their first and last station schedules
      const trainsResult = await db
        .select({
          trainID: trains.trainID,
          trainNumber: trains.trainNumber,
          trainName: trains.trainName,
          maxSpeed: trains.maxSpeed,
          totalCoaches: trains.totalCoaches,
          operatingDays: trains.operatingDays,
          isActive: trains.isActive
        })
        .from(trains)
        .where(eq(trains.isActive, true))
        .limit(20);

      // For each train, get the departure and arrival information
      const trainsWithSchedule = await Promise.all(
        trainsResult.map(async (train) => {
          // Get first station (departure)
          const firstStation = await db
            .select({
              stationName: stations.stationName,
              stationCode: stations.stationCode,
              departureTime: trainSchedules.departureTime,
              stopSequence: trainSchedules.stopSequence
            })
            .from(trainSchedules)
            .innerJoin(stations, eq(trainSchedules.stationID, stations.stationID))
            .where(eq(trainSchedules.trainID, train.trainID))
            .orderBy(asc(trainSchedules.stopSequence))
            .limit(1);

          // Get last station (arrival)
          const lastStation = await db
            .select({
              stationName: stations.stationName,
              stationCode: stations.stationCode,
              arrivalTime: trainSchedules.arrivalTime,
              stopSequence: trainSchedules.stopSequence
            })
            .from(trainSchedules)
            .innerJoin(stations, eq(trainSchedules.stationID, stations.stationID))
            .where(eq(trainSchedules.trainID, train.trainID))
            .orderBy(sql`${trainSchedules.stopSequence} DESC`)
            .limit(1);

          return {
            ...train,
            departureStation: firstStation[0] || null,
            arrivalStation: lastStation[0] || null
          };
        })
      );

      return trainsWithSchedule;
    } catch (error) {
      console.error('Error searching trains:', error);
      return [];
    }
  }

  // Get train by ID
  static async getTrainById(id: string) {
    try {
      const result = await db
        .select()
        .from(trains)
        .where(eq(trains.trainID, parseInt(id)))
        .limit(1);
      
      return result[0] || null;
    } catch (error) {
      console.error('Error fetching train by ID:', error);
      return null;
    }
  }

  // Get train classes
  static async getTrainClasses(trainId: string) {
    try {
      return await db
        .select()
        .from(trainClasses)
        .limit(10);
    } catch (error) {
      console.error('Error fetching train classes:', error);
      return [];
    }
  }

  // Create new train
  static async createTrain(trainData: any) {
    try {
      const result = await db
        .insert(trains)
        .values(trainData)
        .returning();
      
      return result[0];
    } catch (error) {
      console.error('Error creating train:', error);
      throw error;
    }
  }

  // Update train
  static async updateTrain(trainId: string, trainData: any) {
    try {
      const result = await db
        .update(trains)
        .set(trainData)
        .where(eq(trains.trainID, parseInt(trainId)))
        .returning();
      
      return result[0];
    } catch (error) {
      console.error('Error updating train:', error);
      throw error;
    }
  }

  // Delete train (soft delete)
  static async deleteTrain(trainId: string) {
    try {
      await db
        .update(trains)
        .set({ isActive: false })
        .where(eq(trains.trainID, parseInt(trainId)));
      
      return true;
    } catch (error) {
      console.error('Error deleting train:', error);
      throw error;
    }
  }
}