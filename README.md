# Lumen AI

Lumen AI is a self-host-first AI platform. Its initial architecture connects a web interface to a model served locally through Ollama, without a hosted AI-provider API.

## Development

1. Install Node.js 20 or newer.
2. Install dependencies with `npm install`.
3. Run `npm run dev`.
4. Install Ollama on the machine running the model, pull a compatible model, and run Ollama.
5. Configure the endpoint and model name in Settings.

A static website does not host the model weights. Local inference requires a computer or server with sufficient resources.

## Browser access

Configure Ollama's allowed browser origins for the development site. Do not expose an unauthenticated Ollama endpoint to the public internet. For remote use, deploy a protected backend proxy with authentication and rate limits.

## Deployment

The frontend can be deployed as a static site using GitHub Pages. A deployed website cannot access a visitor's local model unless the visitor runs and configures the local runtime and browser access is permitted.

## Current foundation

- Responsive chat interface
- Streaming model responses
- Ollama-compatible endpoint configuration
- Local conversation history
- Model discovery when endpoint access is available
- GitHub Pages build workflow
\n\n## Backend deployment\n\nSee backend/ for the FastAPI service. Deploy it as a Docker Space, wait for model loading, and configure its URL in the frontend settings. The initial API supports chat and text/PDF uploads. Image and video understanding are not yet enabled.\n