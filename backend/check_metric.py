import sqlite3

conn = sqlite3.connect('webguard.db')
rows = conn.execute("""
    SELECT metric, no_combiner, with_combiner
    FROM combiner_results
    WHERE metric LIKE 'map_output%'
""").fetchall()
for r in rows:
    print(r)
conn.close()