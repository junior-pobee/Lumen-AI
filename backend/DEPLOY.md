# Deploy Lumen AI backend on Render

1. Open Render and sign in or create an account.
2. Choose New Blueprint and connect the GitHub repository junior-pobee/Lumen-AI.
3. Render reads the root render.yaml and creates the backend service.
4. During setup, provide the HF_TOKEN environment secret. Create a Hugging Face token with Inference Providers access. Never paste the token into GitHub files or chat.
5. Wait for the build to finish and open the service URL.
6. Visit the service URL followed by /health to confirm it responds.
7. In Lumen AI settings, enter the Render service URL and use Check connection.

This first cloud version runs the FastAPI backend on Render and routes chat generation to Hugging Face Inference Providers using an open-weight model. It does not yet self-host model weights. Free service availability, inference quota, and model provider availability can vary. Render free services sleep when idle and may have limited RAM and CPU. The backend is a prototype and needs abuse protection and stronger access controls before public production use.
