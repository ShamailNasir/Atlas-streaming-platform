FROM python:3.10-slim

WORKDIR /code
ENV ATLAS_PRODUCTION=1

# Copy requirements file from the backend folder
COPY backend/requirements.txt /code/requirements.txt

# Install dependencies
RUN pip install --no-cache-dir --upgrade -r /code/requirements.txt

# Copy all backend code into the container
COPY backend/ /code/

# Create models directory to ensure it exists
RUN mkdir -p /code/models

# Hugging Face Spaces require the container to listen on port 7860
EXPOSE 7860

# Start FastAPI server
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
