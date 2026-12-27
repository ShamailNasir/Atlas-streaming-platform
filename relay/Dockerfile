FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir --only-binary=:all: aiohttp==3.14.5 libtorrent==2.1.3
COPY server.py .
USER 65534:65534
EXPOSE 8080
CMD ["python", "-B", "server.py"]
