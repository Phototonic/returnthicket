-- One row for every time somebody planted trees. All times are in milliseconds since 1970.
CREATE TABLE groves (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL, -- the scrambled email
  drawing TEXT NOT NULL, -- as JSON: the lines, and how high the ground was
  trees INTEGER NOT NULL,
  planted INTEGER NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  waterings INTEGER NOT NULL DEFAULT 0,
  watered TEXT NOT NULL DEFAULT '', -- the last day they got any, like 2027-01-31
  removed INTEGER -- when they were taken out, if they were
) STRICT;
CREATE INDEX groves_by_owner ON groves (owner);
CREATE INDEX groves_by_removed ON groves (removed) WHERE removed IS NOT NULL;

-- What they have to pay off. The page never says which flight it was, only how heavy.
CREATE TABLE tab (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  kind TEXT NOT NULL, -- fly, drive or live
  kg INTEGER NOT NULL,
  added INTEGER NOT NULL,
  removed INTEGER
) STRICT;
CREATE INDEX tab_by_owner ON tab (owner);
CREATE INDEX tab_by_removed ON tab (removed) WHERE removed IS NOT NULL;

-- Everybody's guest book: which animals have dropped in on their thicket.
CREATE TABLE book (
  owner TEXT PRIMARY KEY,
  menu TEXT NOT NULL, -- what's been put out for them: seeds, fruit, water or nothing
  seen TEXT NOT NULL, -- the last day the owner looked in, like 2027-01-31
  guests TEXT NOT NULL -- as JSON: when each kind first came, like {"pigeon":1801386000000}
) STRICT;
