// routes/trainCardRoute.js
const express = require("express");
const router = express.Router();
const pool = require("../db"); // PostgreSQL connection

// COACH DESIGNATION → CLASS MAPPING
const classMapping = {
  "1A": "AC First Class",
  "2A": "AC 2-Tier",
  "3A": "AC 3-Tier",
  "SL": "Sleeper Class",
  "S": "Sleeper Class",
  "CC": "AC Chair Car",
  "2S": "Second Seating",
  "GEN": "General Unreserved"
};

// GET TRAIN CARD DATA
router.get("/train/:trainId/card", async (req, res) => {
  const { trainId } = req.params;

  try {
    // Fetch train info
    const trainResult = await pool.query(
      `SELECT * FROM train WHERE train_id = $1 AND is_active = true`,
      [trainId]
    );

    if (trainResult.rowCount === 0) {
      return res.status(404).json({ message: "Train not found" });
    }

    const train = trainResult.rows[0];

    // Fetch coaches for train
    const coachResult = await pool.query(
      `SELECT * FROM train_coaches 
       WHERE train_id = $1 AND is_active = true
       ORDER BY coach_position ASC`,
      [trainId]
    );

    // Fetch seat data for all coaches
    let coachesData = [];

    for (const coach of coachResult.rows) {
      const seats = await pool.query(
        `SELECT 
            COUNT(*) AS total_seats,
            SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END) AS active_seats
         FROM train_seats 
         WHERE coach_id = $1`,
        [coach.coach_id]
      );

      const totalSeats = seats.rows[0].total_seats;
      const activeSeats = seats.rows[0].active_seats;

      coachesData.push({
        coach_id: coach.coach_id,
        coach_designation: coach.coach_designation,
        class: classMapping[coach.coach_designation.replace(/[0-9]/g, "")] || "Unknown",
        total_seats: totalSeats,
        available_seats: activeSeats,
        status: activeSeats > 0 ? "available" : "not_available",
      });
    }

    res.json({
      train_id: train.train_id,
      train_number: train.train_number,
      train_name: train.train_name,
      coaches: coachesData
    });

  } catch (error) {
    console.error("Error loading train card:", error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
