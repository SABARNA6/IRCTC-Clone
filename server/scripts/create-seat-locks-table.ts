import postgres from 'postgres';

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');

async function createSeatLocksTable() {
  try {
    console.log('Creating seat_locks table...');
    
    // Create the table
    await client`
      CREATE TABLE IF NOT EXISTS seat_locks (
        lock_id varchar(50) PRIMARY KEY,
        seat_id bigint NOT NULL,
        train_id integer NOT NULL,
        journey_date date NOT NULL,
        user_id bigint NOT NULL,
        locked_at timestamp DEFAULT now(),
        expires_at timestamp NOT NULL,
        is_active boolean DEFAULT true
      );
    `;
    
    // Create indexes
    await client`
      CREATE INDEX IF NOT EXISTS idx_seat_locks_seat ON seat_locks (seat_id);
    `;
    
    await client`
      CREATE INDEX IF NOT EXISTS idx_seat_locks_user ON seat_locks (user_id);
    `;
    
    await client`
      CREATE INDEX IF NOT EXISTS idx_seat_locks_expiry ON seat_locks (expires_at);
    `;
    
    // Create unique constraint for active seat locks
    await client`
      CREATE UNIQUE INDEX IF NOT EXISTS unique_active_seat_lock 
      ON seat_locks (seat_id, train_id, journey_date) 
      WHERE is_active = true;
    `;
    
    // Add foreign key constraints
    await client`
      ALTER TABLE seat_locks 
      ADD CONSTRAINT IF NOT EXISTS fk_seat_locks_seat_id 
      FOREIGN KEY (seat_id) REFERENCES train_seats(seat_id);
    `;
    
    await client`
      ALTER TABLE seat_locks 
      ADD CONSTRAINT IF NOT EXISTS fk_seat_locks_train_id 
      FOREIGN KEY (train_id) REFERENCES trains(train_id);
    `;
    
    await client`
      ALTER TABLE seat_locks 
      ADD CONSTRAINT IF NOT EXISTS fk_seat_locks_user_id 
      FOREIGN KEY (user_id) REFERENCES users(user_id);
    `;
    
    console.log('✅ seat_locks table created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating seat_locks table:', error);
  } finally {
    await client.end();
  }
}

// Run the script
createSeatLocksTable().then(() => {
  console.log('Script completed');
  process.exit(0);
});