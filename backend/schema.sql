CREATE TABLE IF NOT EXISTS datasets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    log_file TEXT NOT NULL,
    hostname_file TEXT,
    size_bytes INTEGER,
    status TEXT DEFAULT 'uploaded',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analyses (
    id TEXT PRIMARY KEY,
    dataset_id TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    started_at TEXT,
    finished_at TEXT,
    error TEXT,
    results_json TEXT,
    FOREIGN KEY(dataset_id) REFERENCES datasets(id)
);

CREATE TABLE IF NOT EXISTS combiner_results (
    analysis_id TEXT NOT NULL,
    metric TEXT NOT NULL,
    no_combiner REAL,
    with_combiner REAL,
    improvement_pct REAL,
    PRIMARY KEY(analysis_id, metric)
);