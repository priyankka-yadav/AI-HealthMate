"""Standalone entry point for the disease2 UI and prediction API."""

import uvicorn

from api import app


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
