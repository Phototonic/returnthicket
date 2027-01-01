-- How many of somebody's trees the charity's checkout has said are paid for. The rest is their word.
ALTER TABLE groves ADD COLUMN paid INTEGER NOT NULL DEFAULT 0;
