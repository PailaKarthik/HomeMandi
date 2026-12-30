
-- Restrict delivery partner vehicle options to Bike and Scooter.
-- Preserve existing applications by clearing unsupported legacy values.

ALTER TABLE delivery_applications
DROP CONSTRAINT IF EXISTS delivery_applications_vehicle_check;

UPDATE delivery_applications
SET vehicle = ''
WHERE vehicle NOT IN ('', 'bike', 'scooter');

ALTER TABLE delivery_applications
ADD CONSTRAINT delivery_applications_vehicle_check
CHECK (vehicle IN ('', 'bike', 'scooter'));
