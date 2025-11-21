// Test API response directly
import { db } from './server/db.js';
import { trainClasses, trainCoaches } from './shared/schema.js';
import { eq, sql } from 'drizzle-orm';

async function testAPILogic() {
  try {
    console.log('🔍 Testing API logic for train 26...');
    
    // Simulate the exact query from adminController.getTrainClasses
    const trainClassesList = await db
      .select({
        classID: trainClasses.classID,
        classCode: trainClasses.classCode,
        className: trainClasses.className,
        basePrice: sql`CASE 
          WHEN ${trainClasses.classCode} = '1A' THEN 2500
          WHEN ${trainClasses.classCode} = '2A' THEN 1800
          WHEN ${trainClasses.classCode} = '3A' THEN 1200
          WHEN ${trainClasses.classCode} = 'SL' THEN 400
          WHEN ${trainClasses.classCode} = '2S' THEN 150
          WHEN ${trainClasses.classCode} = 'CC' THEN 800
          WHEN ${trainClasses.classCode} = 'EC' THEN 1200
          ELSE 300
        END`.as('basePrice'),
        isAC: trainClasses.isAC,
        hasBerth: trainClasses.hasBerth
      })
      .from(trainClasses)
      .innerJoin(trainCoaches, eq(trainCoaches.classID, trainClasses.classID))
      .where(eq(trainCoaches.trainID, 26));
    
    console.log('📋 Raw query result:', trainClassesList);
    
    // Remove duplicates (as done in controller)
    const uniqueClasses = trainClassesList.reduce((acc, cls) => {
      const existing = acc.find(c => c.classID === cls.classID);
      if (!existing) {
        acc.push(cls);
      }
      return acc;
    }, []);
    
    console.log('📋 Unique classes:', uniqueClasses);
    
    // Test TrainCard logic
    console.log('\n🧪 Testing TrainCard processing logic...');
    const apiResponse = { classes: uniqueClasses };
    
    if (apiResponse.classes && Array.isArray(apiResponse.classes)) {
      console.log('✅ Response has classes array with length:', apiResponse.classes.length);
      
      const classSummary = {};
      apiResponse.classes.forEach((cls) => {
        console.log('Processing class:', cls);
        if (cls && cls.classCode) {
          const code = cls.classCode || cls.className?.replace(/\s+/g, '').toUpperCase() || 'GEN';
          classSummary[code] = {
            price: (cls.basePrice != null ? cls.basePrice : (cls.price || 300)),
            status: 'Available',
            classId: cls.classID || cls.id
          };
          console.log(`✅ Added class ${code}:`, classSummary[code]);
        } else {
          console.log('❌ Class missing classCode:', cls);
        }
      });
      
      console.log('\n📊 Final classSummary:', classSummary);
      console.log('📊 Object.keys(classSummary).length:', Object.keys(classSummary).length);
      
    } else {
      console.log('❌ Response missing classes array');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit();
  }
}

testAPILogic();