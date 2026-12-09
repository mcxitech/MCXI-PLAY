-- Launch catalog: keep sensor-dependent experiences out of the public catalog
-- until they have dedicated device QA. The gameplay remains available for a
-- later reactivation without deleting templates or historical orders.
UPDATE templates
SET active = 0,
    updated_at = '2026-12-09T00:00:00Z'
WHERE game_type IN ('tilt-labyrinth', 'shake-gift');
