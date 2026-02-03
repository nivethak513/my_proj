import psycopg2, os, json
from datetime import datetime
from uuid import uuid4

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://hocs_user:hocs_pass@localhost:5432/hocs_db")
conn = psycopg2.connect(DATABASE_URL)
cur = conn.cursor()

sample_patients = [
    ("Alice", "Brown", "1979-11-05", "Female", "alice.brown@example.com"),
    ("David", "White", "2000-02-15", "Male", "david.white@example.com")
]

for first, last, dob, gender, email in sample_patients:
    cur.execute("""
        INSERT INTO patients (id, first_name, last_name, date_of_birth, gender, email)
        VALUES (%s,%s,%s,%s,%s,%s)
        RETURNING id;
    """, (uuid4(), first, last, dob, gender, email))

conn.commit()
cur.close()
conn.close()
print("Sample data loaded.")
