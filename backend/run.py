import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=443,
        reload=False,
        ssl_keyfile="./ssl/private.key",
        ssl_certfile="./ssl/certificate.crt"
    )