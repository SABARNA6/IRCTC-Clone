CREATE TABLE "seat_locks" (
	"lock_id" varchar(50) PRIMARY KEY NOT NULL,
	"seat_id" bigint NOT NULL,
	"train_id" integer NOT NULL,
	"journey_date" date NOT NULL,
	"user_id" bigint NOT NULL,
	"locked_at" timestamp DEFAULT now(),
	"expires_at" timestamp NOT NULL,
	"is_active" boolean DEFAULT true
);
--> statement-breakpoint
ALTER TABLE "seat_locks" ADD CONSTRAINT "seat_locks_seat_id_train_seats_seat_id_fk" FOREIGN KEY ("seat_id") REFERENCES "public"."train_seats"("seat_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_locks" ADD CONSTRAINT "seat_locks_train_id_trains_train_id_fk" FOREIGN KEY ("train_id") REFERENCES "public"."trains"("train_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seat_locks" ADD CONSTRAINT "seat_locks_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_seat_locks_seat" ON "seat_locks" USING btree ("seat_id");--> statement-breakpoint
CREATE INDEX "idx_seat_locks_user" ON "seat_locks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_seat_locks_expiry" ON "seat_locks" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_active_seat_lock" ON "seat_locks" USING btree ("seat_id","train_id","journey_date") WHERE "seat_locks"."is_active" = $1;