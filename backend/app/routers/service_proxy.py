import os

import httpx
from fastapi import APIRouter, HTTPException, Request, Response


router = APIRouter(tags=["Local Service Proxy"])

SERVICE_URLS = {
    "disease": os.getenv("DISEASE_SERVICE_URL", "http://127.0.0.1:8000"),
    "report": os.getenv("REPORT_ANALYZER_SERVICE_URL", "http://127.0.0.1:8001"),
    "medicine": os.getenv("MEDICINE_SERVICE_URL", "http://127.0.0.1:8002"),
}

_HOP_BY_HOP_HEADERS = {
    "connection",
    "content-encoding",
    "content-length",
    "host",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
}


async def _forward_request(service: str, request: Request, path: str) -> Response:
    target_url = f"{SERVICE_URLS[service].rstrip('/')}/{path}"
    if request.url.query:
        target_url = f"{target_url}?{request.url.query}"

    request_headers = {
        name: value
        for name, value in request.headers.items()
        if name.lower() not in _HOP_BY_HOP_HEADERS
    }

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(300.0, connect=5.0)
        ) as client:
            upstream = await client.request(
                request.method,
                target_url,
                content=await request.body(),
                headers=request_headers,
            )
    except httpx.RequestError as exc:
        service_name = {
            "disease": "Disease prediction",
            "report": "Report analyzer",
            "medicine": "Medicine assistant",
        }[service]
        raise HTTPException(
            status_code=502,
            detail=f"{service_name} service is unavailable.",
        ) from exc

    response_headers = {
        name: value
        for name, value in upstream.headers.items()
        if name.lower() not in _HOP_BY_HOP_HEADERS
    }
    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        headers=response_headers,
    )


@router.api_route(
    "/api/disease/{path:path}",
    methods=["GET", "POST", "OPTIONS"],
)
async def proxy_disease_service(path: str, request: Request):
    return await _forward_request("disease", request, f"api/disease/{path}")


@router.api_route(
    "/api/report/{path:path}",
    methods=["GET", "POST", "OPTIONS"],
)
async def proxy_report_service(path: str, request: Request):
    return await _forward_request("report", request, f"api/report/{path}")


@router.api_route(
    "/api/medicine/{path:path}",
    methods=["GET", "OPTIONS"],
)
async def proxy_medicine_service(path: str, request: Request):
    return await _forward_request("medicine", request, f"api/medicine/{path}")
