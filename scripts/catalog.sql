-- SQLite 3. Editorial staging only. Do not serve from dist.
PRAGMA foreign_keys=ON;
CREATE TABLE source(id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL, revision TEXT NOT NULL, sha256 TEXT NOT NULL CHECK(length(sha256)=64), rights TEXT NOT NULL DEFAULT 'pending');
CREATE TABLE entity(id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','review','approved','retired')));
CREATE TABLE revision(entity TEXT NOT NULL REFERENCES entity,source TEXT NOT NULL REFERENCES source,section TEXT NOT NULL,lang TEXT NOT NULL CHECK(lang IN ('es','eu')),title TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(entity,source,section,lang));
CREATE TABLE location(entity TEXT NOT NULL REFERENCES entity,source TEXT NOT NULL REFERENCES source,locator TEXT NOT NULL,lon REAL NOT NULL CHECK(lon BETWEEN -180 AND 180),lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90),accuracy TEXT NOT NULL,verified INTEGER NOT NULL DEFAULT 0 CHECK(verified IN(0,1)),PRIMARY KEY(entity,source,locator));
CREATE TABLE atlas_link(entity TEXT NOT NULL REFERENCES entity,atlas_id TEXT NOT NULL,relation TEXT NOT NULL,meters REAL,reviewed INTEGER NOT NULL DEFAULT 0 CHECK(reviewed IN(0,1)),PRIMARY KEY(entity,atlas_id));
CREATE TABLE claim(id INTEGER PRIMARY KEY,entity TEXT NOT NULL REFERENCES entity,source TEXT NOT NULL REFERENCES source,locator TEXT NOT NULL,statement TEXT NOT NULL,year_start INTEGER,year_end INTEGER,confidence TEXT NOT NULL, CHECK(year_start IS NULL OR year_end IS NULL OR year_start<=year_end));
CREATE INDEX title_lookup ON revision(lang,title);
CREATE INDEX by_atlas ON atlas_link(atlas_id);
