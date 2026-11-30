-- R-MR1: how many saved builds still carry the old catback_full Milltek pair.
-- READ-ONLY and informational (BACKLOG R-MR1). Nothing to migrate either way:
-- the app reads these builds through normaliseBuildMap() and the row rewrites
-- itself on the owner's next save (feat/platform-registry @ 6fdcc93).
--
-- Darrell: paste into the Supabase SQL editor. The transaction is read-only,
-- so it can't write even by accident; ROLLBACK ends it.

begin transaction read only;

select
  count(*) filter (where installed_map->>'catback_full' = 'milltek_res')                       as installed,
  count(*) filter (where wishlist_map ->>'catback_full' = 'milltek_res')                       as wishlist,
  count(*) filter (where installed_map->>'catback_full' = 'milltek_res'
                      or wishlist_map ->>'catback_full' = 'milltek_res')                       as builds_affected,
  -- Of those, how many already have a different cat-back fitted (the remap keeps
  -- that one and drops the duplicate, rather than moving it).
  count(*) filter (where installed_map->>'catback_full' = 'milltek_res'
                     and coalesce(installed_map->>'catback', '') <> '')                        as installed_catback_taken,
  count(*) filter (where wishlist_map ->>'catback_full' = 'milltek_res'
                     and coalesce(wishlist_map ->>'catback', '') <> '')                        as wishlist_catback_taken
from public.builds;

rollback;
