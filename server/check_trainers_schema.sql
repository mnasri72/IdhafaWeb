-- Check trainers table columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'trainers'
ORDER BY ordinal_position;
