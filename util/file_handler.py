import os
import uuid
import shutil

UPLOAD_DIR="uploads"
ALLOWED_EXTENSIONS=(".mp3",".wav",".m4a")

def ensure_upload_dir():
    if not os.path.exists(UPLOAD_DIR):
        os.makedirs(UPLOAD_DIR)

def is_valid_extension(filename:str)->bool:
    return filename.lower().endswith(ALLOWED_EXTENSIONS)

def generate_unique_filename(filename:str)->str:
    return f"{uuid.uuid4()}_{filename}"

def save_file(file, filename:str)->str:
    file_path=os.path.join(UPLOAD_DIR,filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        return file_path
def delete_file(file_path:str):
    if os.path.exists(file_path):
        os.remove(file_path) 