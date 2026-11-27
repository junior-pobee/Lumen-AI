# Lumen AI

Lumen AI is an experimental assistant project using a web interface and an open-weight model accessed through a backend.

## Frontend

The frontend is a static site deployable on GitHub Pages.

## Backend

The FastAPI service is in `backend/`. The initial cloud setup runs the API on Render and uses Hugging Face Inference Providers for model inference. It is not yet self-hosting model weights.

See `backend/DEPLOY.md` for deployment steps.

## Current capabilities

- Responsive chat interface
- Local conversation history
- Backend health check
- Text and PDF file extraction
- Model response generation through the configured provider

Image/video understanding, voice, live research tools, streaming, persistent server-side memory, and production access controls are not yet implemented.
