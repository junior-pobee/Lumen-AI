import os
import logging
import httpx
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("lumen-ai")

MODEL_ID = os.getenv("MODEL_ID", "gemini-3.8-flash")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL_ID}:generateContent"
app = FastAPI(title="Lumen AI API", version="0.3.0")
origins = os.getenv("CORS_ORIGINS", "https://junior-pobee.github.io").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class ChatRequest(BaseModel):
    messages: list[dict] = Field(min_length=1, max_length=30)
    max_new_tokens: int = Field(default=512, ge=1, le=1024)

@app.get("/")
async def root():
    return {"service": "Lumen AI", "status": "ready" if GEMINI_API_KEY else "needs_configuration"}

@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL_ID, "configured": bool(GEMINI_API_KEY)}

@app.post("/chat")
async def chat(payload: ChatRequest):
    if not GEMINI_API_KEY:
        raise HTTPException(503, "The backend owner must configure the GEMINI_API_KEY secret.")
    messages = payload.messages[-20:]
    contents = []
    system_parts = []
    for message in messages:
        role = message.get("role")
        if role not in {"system", "user", "assistant"}:
            raise HTTPException(400, "Unsupported message role.")
        content = message.get("content", "")
        if not isinstance(content, str) or len(content) > 120000:
            raise HTTPException(400, "Message content is invalid or too large.")
        if not content.strip():
            continue
        if role == "system":
            system_parts.append(content)
        else:
            contents.append({"role": "model" if role == "assistant" else "user", "parts": [{"text": content}]})
    if not contents:
        raise HTTPException(400, "A user message is required.")
    body = {
        "contents": contents,
        "generationConfig": {
            "maxOutputTokens": payload.max_new_tokens,
            "temperature": 0.7
        }
    }
    if system_parts:
        body["systemInstruction"] = {"parts": [{"text": "\n\n".join(system_parts)}]}
    headers = {"x-goog-api-key": GEMINI_API_KEY, "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(GEMINI_URL, headers=headers, json=body)
        if response.status_code >= 400:
            logger.error("Gemini provider error: status=%s body=%s", response.status_code, response.text[:1500])
            raise HTTPException(response.status_code if response.status_code < 500 else 502, "Gemini could not complete the request. Check the backend logs for the provider error.")
        data = response.json()
        parts = data["candidates"][0]["content"]["parts"]
        answer = "".join(part.get("text", "") for part in parts if isinstance(part, dict))
        if not answer.strip():
            logger.error("Gemini returned no text: %s", str(data)[:1500])
            raise HTTPException(502, "Gemini returned an empty response.")
        return {"response": answer, "model": MODEL_ID}
    except httpx.TimeoutException as exc:
        logger.exception("Gemini provider request timed out")
        raise HTTPException(504, "The model request timed out.") from exc
    except httpx.HTTPError as exc:
        logger.exception("Gemini provider connection failed")
        raise HTTPException(502, "The model provider is temporarily unavailable.") from exc
    except (KeyError, IndexError, TypeError) as exc:
        logger.exception("Gemini returned an unexpected response")
        raise HTTPException(502, "The model provider returned an unexpected response.") from exc

@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    name = file.filename or "file"
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(413, "Files are limited to 10 MB.")
    text = ""
    if name.lower().endswith((".txt", ".md", ".csv", ".json", ".py", ".js", ".html", ".css")):
        text = content.decode("utf-8", errors="replace")
    elif name.lower().endswith(".pdf"):
        try:
            import fitz
            doc = fitz.open(stream=content, filetype="pdf")
            text = "\n".join(page.get_text() for page in doc)[:120000]
        except Exception as exc:
            raise HTTPException(400, "Could not extract text from this PDF.") from exc
    else:
        raise HTTPException(415, "This initial release supports text-based files and PDFs.")
    return {"filename": name, "text": text[:120000]}
