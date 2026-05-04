from fastapi import FastAPI
from pydantic import BaseModel
import subprocess
import tempfile
import os
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow all for now
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Updated Request Model
class CodeRequest(BaseModel):
    code: str
    input: str = ""   # 🔥 NEW: input support


@app.get("/")
def home():
    return {"message": "Backend is working!"}


@app.post("/run")
def run_code(request: CodeRequest):
    try:
        # Create a temporary Python file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".py") as temp_file:
            temp_file.write(request.code.encode())
            temp_file_path = temp_file.name

        # 🔥 Execute with input
        result = subprocess.run(
            ["python", temp_file_path],
            input=request.input,        # 🔥 KEY LINE
            capture_output=True,
            text=True,
            timeout=5
        )

        # Clean up temp file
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