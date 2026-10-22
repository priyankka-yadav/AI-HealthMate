
from sqlalchemy import func
from app.database import SessionLocal, engine
from app.models.blood_bank import BloodBank

db = SessionLocal()

try:
    print("Database type:", engine.dialect.name)

    total = db.query(func.count(BloodBank.id)).scalar()
    print("Total blood-bank records:", total)

    records = db.query(BloodBank).limit(10).all()

    print("\nSample records:")
    for bank in records:
        print(
            f"Name: {bank.name} | "
            f"District/City: {bank.city} | "
            f"Address: {bank.address}"
        )

    print("\nDistinct district/city values:")
    locations = (
        db.query(BloodBank.city)
        .distinct()
        .order_by(BloodBank.city)
        .all()
    )

    for location in locations:
        print(location[0])

except Exception as e:
    print("Database check failed:", e)

finally:
    db.close()
