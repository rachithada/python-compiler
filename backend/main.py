from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import subprocess
import tempfile
import os
from fastapi.middleware.cors import CORSMiddleware
import uuid
from typing import List

app = FastAPI()

# =========================================
# GLOBAL STORAGE
# =========================================
code_storage = {}

# =========================================
# CORS
# =========================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================================
# FILE MODEL
# =========================================
class FileItem(BaseModel):
    name: str
    code: str

# =========================================
# RUN CODE MODEL
# =========================================
class RunRequest(BaseModel):
    code: str
    input: str = ""

# =========================================
# SAVE PROJECT MODEL
# =========================================
class SaveRequest(BaseModel):
    files: List[FileItem]

# =========================================
# HOME
# =========================================
@app.get("/")
def home():
    return {"message": "Backend is working!"}

# =========================================
# RUN CODE
# =========================================
@app.post("/run")
def run_code(request: RunRequest):
    try:

        # Create temporary file
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".py",
            mode="w",
            encoding="utf-8"
        ) as temp_file:

            temp_file.write(request.code)
            temp_file_path = temp_file.name

        # Execute code
        result = subprocess.run(
            ["python", temp_file_path],
            input=request.input,
            capture_output=True,
            text=True,
            timeout=5
        )

        # Delete temp file
        os.remove(temp_file_path)

        return {
            "stdout": result.stdout,
            "stderr": result.stderr
        }

    except subprocess.TimeoutExpired:
        return {
            "stdout": "",
            "stderr": "Execution timed out (possible infinite loop)"
        }

    except Exception as e:
        return {
            "stdout": "",
            "stderr": str(e)
        }

# =========================================
# SAVE PROJECT
# =========================================
@app.post("/save")
def save_code(data: SaveRequest):

    code_id = str(uuid.uuid4())

    # Save all files
    code_storage[code_id] = data.files

    print("\n🔥 PROJECT SAVED")
    print("🆔 ID:", code_id)
    print("📦 STORAGE:", code_storage)

    return {
        "id": code_id
    }

# =========================================
# IMPORT PROJECT
# =========================================
@app.get("/code/{code_id}")
def get_code(code_id: str):

    print("\n🔍 IMPORT REQUEST")
    print("🆔 REQUESTED:", code_id)

    if code_id in code_storage:

        print("✅ PROJECT FOUND")

        return {
            "files": code_storage[code_id]
        }

    print("❌ PROJECT NOT FOUND")

    raise HTTPException(
        status_code=404,
        detail="Code not found"
    )