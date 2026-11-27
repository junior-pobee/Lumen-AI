import os
from typing import Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import AutoTokenizer, AutoModelForCausalLM
import torch

MODEL_ID = os.getenv("MODEL_ID", "Qwen/Qwen2.5-0.5B-Instruct")
app = FastAPI(title="Lumen AI API", version="0.1.0")
origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["*"], allow_headers=["*"])
tokenizer = None
model = None

@app.on_event("startup")
async def load_model():
    global tokenizer, model
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
    model = AutoModelForCausalLM.from_pretrained(MODEL_ID, torch_dtype=torch.float32, low_cpu_mem_usage=True)
    model.eval()

class ChatRequest(BaseModel):
    messages: list
    max_new_tokens: Optional[int] = 512

@app.get("/")
async def root():
    return {"service": "Lumen AI", "status": "ready" if model is not None else "loading"}

@app.get("/health")
async def health():
    return {"status": "ok", "model": MODEL_ID, "loaded": model is not None}

@app.post("/chat")
async def chat(payload: ChatRequest):
    if model is None or tokenizer is None:
        raise HTTPException(503, "Model is still loading.")
    messages = payload.messages[-12:]
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(prompt, return_tensors="pt")
    with torch.inference_mode():
        outputs = model.generate(**inputs, max_new_tokens=min(max(payload.max_new_tokens or 512, 1), 1024), do_sample=True, temperature=0.7, top_p=0.9, pad_token_id=tokenizer.eos_token_id)
    answer = tokenizer.decode(outputs[0][inputs.input_ids.shape[1]:], skip_special_tokens=True).strip()
    return {"response": answer, "model": MODEL_ID}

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
        raise HTTPException(415, "This initial release supports text-based files and PDFs. Image and video understanding are being added.")
    return {"filename": name, "text": text[:120000]}
