'use strict';
/* जाँच के लिए कंप्यूटर के अंदर चलने वाला Postgres (PGlite) */
module.exports = async dir => {
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = await PGlite.create(dir);
  return { query: (s, p) => pg.query(s, p), exec: s => pg.exec(s), tx: fn => pg.transaction(fn), close: () => pg.close() };
};
