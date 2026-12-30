import type { Database } from 'better-sqlite3';

/** The most food cards a child ever sees at once, the right one included. */
const MOST_FOOD_CARDS = 3;
const SOURCES_PER_FACT = 2;

/** Each query returns one row, with a `problem`, for everything that is wrong. */
const checks = [
  `SELECT animal.id || ': "' || topic.id || '" has ' || count(DISTINCT source.publisher)
     || ' of ${String(SOURCES_PER_FACT)} publishers' AS problem
   FROM animal CROSS JOIN topic
   LEFT JOIN fact_source ON fact_source.animal_id = animal.id AND fact_source.topic_id = topic.id
   LEFT JOIN source ON source.url = fact_source.source_url
   WHERE animal.status <> 'draft'
   GROUP BY animal.id, topic.id
   HAVING count(DISTINCT source.publisher) < ${String(SOURCES_PER_FACT)}`,

  `SELECT id || ': lives nowhere' AS problem
   FROM animal WHERE id NOT IN (SELECT animal_id FROM animal_place)`,

  `SELECT animal.id || ': has ' || count(food_id) || ' main foods instead of 1' AS problem
   FROM animal LEFT JOIN animal_food ON animal_id = animal.id AND role = 'main'
   GROUP BY animal.id HAVING count(food_id) <> 1`,

  `SELECT animal.id || ': needs ${String(MOST_FOOD_CARDS - 1)} foods it never eats, has '
     || count(food_id) AS problem
   FROM animal LEFT JOIN animal_food ON animal_id = animal.id AND role = 'never'
   GROUP BY animal.id HAVING count(food_id) < ${String(MOST_FOOD_CARDS - 1)}`,

  `SELECT animal_id || ': the question in "' || question_name.locale || '" doesn''t say "' || name
     || '"' AS problem
   FROM question_name
   JOIN line ON line.id = 'animal.' || animal_id || '.ask' AND line.locale = question_name.locale
   WHERE instr(lower(caption), lower(name)) = 0`,
];

/** A name like "Java (Jawa)" counts as two: a question may hold neither. */
function namesOfPlaces(db: Database): string[] {
  const captions = db
    .prepare<[], string>(`SELECT caption FROM line WHERE id LIKE 'place.%.name'`)
    .pluck()
    .all();
  return [
    ...new Set(captions.flatMap((caption) => caption.toLowerCase().split(/\s*[()]\s*/))),
  ].filter(Boolean);
}

function questionsThatGiveThePlaceAway(db: Database): string[] {
  const names = namesOfPlaces(db);
  return db
    .prepare<[], { id: string; caption: string }>(
      `SELECT animal.id, caption FROM animal JOIN line ON line.id = 'animal.' || animal.id || '.ask'`,
    )
    .all()
    .flatMap(({ id, caption }) =>
      names
        .filter((name) => caption.toLowerCase().includes(name))
        .map((name) => `${id}: the question "${caption}" gives "${name}" away`),
    );
}

/** Everything that is wrong with the facts, in words a person can act on. */
export function findProblems(db: Database): string[] {
  return [
    ...checks.flatMap((check) => db.prepare<[], string>(check).pluck().all()),
    ...questionsThatGiveThePlaceAway(db),
  ];
}
