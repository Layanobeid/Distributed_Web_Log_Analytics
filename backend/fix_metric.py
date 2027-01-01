import sqlite3

conn = sqlite3.connect('webguard.db')
cur = conn.cursor()
cur.execute("""
    UPDATE combiner_results
    SET metric = 'map_output_materialized_bytes'
    WHERE metric = 'map_output_materialized'
""")
conn.commit()
print("updated rows:", cur.rowcount)
conn.close()