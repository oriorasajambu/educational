-- The build fills this database from the text files beside it, checks it, and throws it away.

CREATE TABLE locale (id TEXT PRIMARY KEY);

CREATE TABLE line (
  id TEXT NOT NULL,
  locale TEXT NOT NULL REFERENCES locale (id),
  caption TEXT NOT NULL CHECK (trim(caption) <> ''),
  PRIMARY KEY (id, locale)
);

CREATE TABLE place (
  id TEXT PRIMARY KEY,
  sort INTEGER NOT NULL,
  bubble INTEGER NOT NULL CHECK (bubble IN (0, 1)) -- too small on the map, so drawn enlarged
);

CREATE TABLE food (id TEXT PRIMARY KEY, sort INTEGER NOT NULL);

CREATE TABLE habitat (id TEXT PRIMARY KEY);

CREATE TABLE animal (
  id TEXT PRIMARY KEY,
  scientific_name TEXT NOT NULL UNIQUE,
  habitat_id TEXT NOT NULL REFERENCES habitat (id),
  status TEXT NOT NULL CHECK (status IN ('draft', 'sourced', 'reviewed'))
);

-- What a question calls the animal. It must not give the island away.
CREATE TABLE question_name (
  animal_id TEXT NOT NULL REFERENCES animal (id),
  locale TEXT NOT NULL REFERENCES locale (id),
  name TEXT NOT NULL,
  PRIMARY KEY (animal_id, locale)
);

-- Every place where the animal lives in the wild today. All of them are right answers.
CREATE TABLE animal_place (
  animal_id TEXT NOT NULL REFERENCES animal (id),
  place_id TEXT NOT NULL REFERENCES place (id),
  PRIMARY KEY (animal_id, place_id)
);

-- main: the right answer. also: eaten too, so never offered. never: may be offered as a wrong answer.
CREATE TABLE animal_food (
  animal_id TEXT NOT NULL REFERENCES animal (id),
  food_id TEXT NOT NULL REFERENCES food (id),
  role TEXT NOT NULL CHECK (role IN ('main', 'also', 'never')),
  PRIMARY KEY (animal_id, food_id)
);

CREATE TABLE source (
  url TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  publisher TEXT NOT NULL,
  read_on TEXT NOT NULL CHECK (read_on = date(read_on))
);

CREATE TABLE topic (id TEXT PRIMARY KEY);
INSERT INTO topic (id) VALUES ('place'), ('food'), ('habitat'), ('fun'), ('rarity');

CREATE TABLE fact_source (
  animal_id TEXT NOT NULL REFERENCES animal (id),
  topic_id TEXT NOT NULL REFERENCES topic (id),
  source_url TEXT NOT NULL REFERENCES source (url),
  PRIMARY KEY (animal_id, topic_id, source_url)
);
