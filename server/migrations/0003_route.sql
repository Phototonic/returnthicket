-- Which flight it was, like "London to New York, one way". It's empty for the ones from before this was kept,
-- until their owner says that it's fine.
ALTER TABLE tab ADD COLUMN route TEXT NOT NULL DEFAULT '';
