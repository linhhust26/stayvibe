
CREATE EXTENSION IF NOT EXISTS btree_gist
@@

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'exclude_booking_rooms_overlapping_stay'
    ) THEN
        ALTER TABLE booking_rooms
            ADD CONSTRAINT exclude_booking_rooms_overlapping_stay
            EXCLUDE USING gist (
                room_id WITH =,
                daterange(check_in_date, check_out_date, '[)') WITH &&
            )
            WHERE (active);
    END IF;
END
$$
@@
