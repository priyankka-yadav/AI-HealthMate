
import json
from pathlib import Path

from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.blood_bank import BloodBank

DATA_FILE = (
    Path(__file__).parent
    / "data"
    / "chhattisgarh_blood_banks_v2.json"
)


def import_blood_banks():
    if not DATA_FILE.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_FILE}")

    with DATA_FILE.open("r", encoding="utf-8") as file:
        data = json.load(file)

    # Support either a list or a dictionary containing the records.
    if isinstance(data, dict):
        for key in ("blood_banks", "hospitals", "data", "records"):
            if isinstance(data.get(key), list):
                data = data[key]
                break

    if not isinstance(data, list):
        raise ValueError("Expected a list of hospital records in JSON.")

    db: Session = SessionLocal()

    try:
        inserted = 0
        skipped = 0

        for item in data:
            if not isinstance(item, dict):
                skipped += 1
                continue

            name = item.get("name") or item.get("hospital_name")
            district = (
                item.get("district")
                or item.get("city")
                or item.get("district_name")
            )
            address = item.get("address") or item.get("location") or ""

            if not name or not district:
                skipped += 1
                continue

            name = str(name).strip()
            district = str(district).strip()
            address = str(address).strip()

            # Avoid inserting the same hospital twice.
            existing = (
                db.query(BloodBank)
                .filter(
                    BloodBank.name.ilike(name),
                    BloodBank.city.ilike(district),
                )
                .first()
            )

            if existing:
                skipped += 1
                continue

            bank = BloodBank(
                name=name,
                city=district,
                address=address or "Address not provided",
                phone=(
                    str(item.get("phone") or item.get("contact") or "").strip()
                    or None
                ),
                verified=False,
            )

            db.add(bank)
            inserted += 1

        db.commit()
        print(f"Import completed. Inserted: {inserted}, skipped: {skipped}")

        total = db.query(BloodBank).count()
        print(f"Total records now in database: {total}")

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    import_blood_banks()
