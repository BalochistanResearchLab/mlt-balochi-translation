# Add these two lines at the very top of run.py
from dotenv import load_dotenv
load_dotenv()

import uvicorn
import os

if __name__ == "__main__":
    # In development, we might not want SSL or might want to use a different port
    # Check if SSL files exist before trying to use them
    ssl_key = "./ssl/private.key"
    ssl_cert = "./ssl/certificate.crt"
    
    use_ssl = os.path.exists(ssl_key) and os.path.exists(ssl_cert)
    
    if use_ssl:
        print("Starting with SSL...")
        uvicorn.run(
            "app.main:app",
            host="0.0.0.0",
            port=443,
            reload=False,
            ssl_keyfile=ssl_key,
            ssl_certfile=ssl_cert
        )
    else:
        print("SSL certificates not found, starting on port 8000 without SSL...")
        uvicorn.run(
            "app.main:app",
            host="0.0.0.0",
            port=8000,
            reload=False
        )