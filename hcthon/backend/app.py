"""AgroAssist server and secure Crop Health AI proxy.

Keep CROP_HEALTH_API_KEY only in backend/.env. It is never sent to the browser.
"""

import base64
import json
import os
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from flask import Flask, jsonify, request, send_from_directory


BACKEND_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BACKEND_DIR.parent / "SIH2" / "agro-assist"
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_SIZE = 10 * 1024 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_IMAGE_SIZE


def load_local_env():
    """Read backend/.env for local development without an extra package."""
    env_file = BACKEND_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_local_env()


@app.get("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/pages/<path:filename>")
def frontend_pages(filename):
    return send_from_directory(FRONTEND_DIR / "pages", filename)


@app.get("/css/<path:filename>")
def frontend_css(filename):
    return send_from_directory(FRONTEND_DIR / "css", filename)


@app.get("/js/<path:filename>")
def frontend_js(filename):
    return send_from_directory(FRONTEND_DIR / "js", filename)


@app.get("/assets/<path:filename>")
def frontend_assets(filename):
    return send_from_directory(FRONTEND_DIR / "assets", filename)


@app.get("/api/health")
def health_check():
    return jsonify({"ready": bool(os.environ.get("CROP_HEALTH_API_KEY"))})


@app.post("/api/crop-analysis")
def crop_analysis():
    """Send an uploaded leaf/crop image to the configured Kindwise Crop API."""
    api_key = os.environ.get("CROP_HEALTH_API_KEY")
    image = request.files.get("image")
    if not api_key:
        return jsonify({"error": "API key missing. Add CROP_HEALTH_API_KEY to backend/.env."}), 500
    if not image or not image.filename:
        return jsonify({"error": "Please select a crop image."}), 400
    if image.mimetype not in ALLOWED_IMAGE_TYPES:
        return jsonify({"error": "Upload a JPG, PNG, or WebP image."}), 400

    image_bytes = image.read()
    if not image_bytes:
        return jsonify({"error": "The selected image is empty."}), 400
    if len(image_bytes) > MAX_IMAGE_SIZE:
        return jsonify({"error": "The image must be smaller than 10 MB."}), 400

    payload = json.dumps({"images": [base64.b64encode(image_bytes).decode("ascii")]}).encode("utf-8")
    upstream_request = Request(
        "https://crop.kindwise.com/api/v1/identification",
        data=payload,
        headers={"Api-Key": api_key, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(upstream_request, timeout=30) as upstream_response:
            result = json.loads(upstream_response.read().decode("utf-8"))
    except HTTPError as error:
        if error.code in {401, 403}:
            message = "Crop API rejected the key. Check CROP_HEALTH_API_KEY."
        elif error.code == 429:
            message = "Crop API rate limit reached. Please try again later."
        else:
            message = f"Crop API request failed ({error.code})."
        return jsonify({"error": message}), 502
    except (URLError, TimeoutError):
        return jsonify({"error": "Could not reach the Crop API. Please try again."}), 502

    result_data = result.get("result", {})
    disease_options = result_data.get("disease", {}).get("suggestions", [])
    crop_options = result_data.get("crop", {}).get("suggestions", [])
    disease = disease_options[0] if disease_options else {}
    crop = crop_options[0] if crop_options else {}
    description = disease.get("details", {}).get("description")
    return jsonify({
        "crop": crop.get("name", "Unknown crop"),
        "disease": disease.get("name", "No disease identified"),
        "confidence": round(disease.get("probability", 0) * 100),
        "advisory": description or "Inspect the plant and consult a local agriculture expert before applying treatment.",
    })


@app.errorhandler(413)
def image_too_large(_error):
    return jsonify({"error": "The image must be smaller than 10 MB."}), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
