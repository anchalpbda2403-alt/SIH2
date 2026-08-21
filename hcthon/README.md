# AgroAssist Crop AI

The Crop AI page uploads a crop photo to the local Flask server. The server calls
the Kindwise Crop Health API, so the API key is never exposed in browser code.

## Run locally (PowerShell)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `backend/.env` and replace `your_api_key_here` with your **Kindwise Crop
Health API** key. Then start the app:

```powershell
python app.py
```

Open [http://127.0.0.1:5000/pages/crop-ai.html](http://127.0.0.1:5000/pages/crop-ai.html).

Do not open the HTML file directly: it must be served by Flask so the `/api/crop-analysis`
request reaches the server. Supported image types are JPG, PNG, and WebP; maximum size is 10 MB.
