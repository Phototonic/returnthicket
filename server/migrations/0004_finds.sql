-- What has fallen out of their tree, as JSON: when each kind first did, like {"twig":1801386000000}
ALTER TABLE book ADD COLUMN finds TEXT NOT NULL DEFAULT '{}';
