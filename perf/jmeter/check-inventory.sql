-- Run against an isolated PostgreSQL stack after concurrency tests.
-- The first query must return zero overlapping active allocations.
SELECT count(*) AS overlapping_active_allocations
FROM booking_rooms first
JOIN booking_rooms second
  ON first.id < second.id AND first.room_id = second.room_id
 AND first.active AND second.active
 AND daterange(first.check_in_date, first.check_out_date, '[)')
     && daterange(second.check_in_date, second.check_out_date, '[)');

-- Histories remain visible, including inactive allocations after checkout/expiry.
SELECT booking.status, count(DISTINCT booking.id) AS bookings, count(alloc.id) AS allocations
FROM bookings booking
LEFT JOIN booking_rooms alloc ON alloc.booking_id = booking.id
GROUP BY booking.status
ORDER BY booking.status;
