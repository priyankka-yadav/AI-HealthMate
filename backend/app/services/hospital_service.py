import math

import httpx
from fastapi import HTTPException

OVERPASS_URL = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"


def calculate_distance_km(
    lat1: float,
    lon1: float,
    lat2: float,
    lon2: float,
) -> float:
    """Calculate straight-line distance between two coordinates."""
    earth_radius_km = 6371.0

    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)

    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )

    a = min(1.0, max(0.0, a))
    return 2 * earth_radius_km * math.asin(math.sqrt(a))


async def find_nearby_hospitals(
    latitude: float,
    longitude: float,
    radius_meters: int = 10000,
) -> list[dict]:
    """Fetch nearby hospitals from OpenStreetMap's Overpass API."""

    query = f"""
    [out:json][timeout:25];
    (
      node["amenity"="hospital"](around:{radius_meters},{latitude},{longitude});
      way["amenity"="hospital"](around:{radius_meters},{latitude},{longitude});
      relation["amenity"="hospital"](around:{radius_meters},{latitude},{longitude});
      node["healthcare"="hospital"](around:{radius_meters},{latitude},{longitude});
      way["healthcare"="hospital"](around:{radius_meters},{latitude},{longitude});
      relation["healthcare"="hospital"](around:{radius_meters},{latitude},{longitude});
    );
    out center tags;
    """

    try:
        async with httpx.AsyncClient(timeout=35.0) as client:
            response = await client.post(
                OVERPASS_URL,
                data={"data": query},
                headers={"User-Agent": "AI-HealthMate/1.0"},
            )
            response.raise_for_status()
            data = response.json()

    except (httpx.HTTPError, ValueError) as exc:
        print(
            f"Overpass request failed: {type(exc).__name__}: {exc}"
        )
        raise HTTPException(
            status_code=502,
            detail="The hospital search service is temporarily unavailable. Please try again.",
        ) from exc

    hospitals = []
    seen_ids = set()

    for item in data.get("elements", []):
        tags = item.get("tags") or {}

        item_id = f"{item.get('type')}-{item.get('id')}"
        name = tags.get("name")

        if item_id in seen_ids or not name:
            continue

        lat = item.get("lat", (item.get("center") or {}).get("lat"))
        lon = item.get("lon", (item.get("center") or {}).get("lon"))

        if lat is None or lon is None:
            continue

        distance = calculate_distance_km(
            latitude, longitude, float(lat), float(lon)
        )

        address = tags.get("addr:full")
        if not address:
            address_parts = [
                tags.get("addr:housenumber"),
                tags.get("addr:street"),
                tags.get("addr:city"),
                tags.get("addr:postcode"),
            ]
            address = ", ".join(
                part for part in address_parts if part
            ) or None

        hospitals.append(
            {
                "id": item_id,
                "name": name,
                "address": address,
                "phone": tags.get("contact:phone") or tags.get("phone"),
                "website": tags.get("contact:website") or tags.get("website"),
                "latitude": float(lat),
                "longitude": float(lon),
                "distance_km": round(distance, 2),
            }
        )

        seen_ids.add(item_id)

    hospitals.sort(key=lambda hospital: hospital["distance_km"])
    return hospitals