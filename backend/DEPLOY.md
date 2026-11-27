# Deploy Lumen AI backend

1. Create a Hugging Face account and a Docker Space named Lumen AI API.
2. Copy the Space repository identifier (username/space-name).
3. In the GitHub repository Settings, open Secrets and variables, Actions, and add:
   - HF_TOKEN: a Hugging Face write token limited to the Space deployment you use.
   - HF_SPACE: your Space repository identifier.
4. Push changes to backend/ or manually run the Deploy Lumen Backend workflow.
5. Wait for the Space build and model initialization. CPU model initialization can take several minutes.
6. Set the backend URL in Lumen AI Settings and use Check connection.

Keep tokens private. Do not place them in source code or chat. The current prototype endpoint is not yet equipped with production authentication, abuse protection or rate limiting. Do not treat it as a production service until those controls are implemented.
