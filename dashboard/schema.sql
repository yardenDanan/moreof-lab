CREATE TABLE IF NOT EXISTS lab (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL CHECK(json_valid(state))
);
INSERT OR IGNORE INTO lab(id,state) VALUES(1,'{"tasks":[{"id":"labels","title":"Verify Home and Up Next labels","done":false},{"id":"noise","title":"Measure natural feed variation","done":false},{"id":"cohort","title":"Test alternative sample thresholds","done":false}],"budget":null,"events":[]}');
