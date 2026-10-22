
from sqlalchemy import text
from app.database import engine

with engine.begin() as connection:
    connection.execute(
        text("""
            ALTER TABLE blood_banks
            ALTER COLUMN phone TYPE VARCHAR(100)
        """)
    )

print("Success: blood_banks.phone now supports up to 100 characters.")
