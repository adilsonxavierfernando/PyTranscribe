from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from services.transcriber import Transcriber
from util.file_handler import (ensure_upload_dir,is_valid_extension, generate_unique_filename, save_file,delete_file)
from services.history_db import init_db, add_transcription, get_history, clear_history

app= FastAPI(title="API de Transcricao", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()
ensure_upload_dir()
transcriber=Transcriber(model_size="base")

#endpoints

@app.get("/")
def home():
    return {"status":"online",
    "message":"API ativa"}

@app.get("/history/")
def get_history_route():
    return get_history()

@app.delete("/history/")
def api_clear_history():
    clear_history()
    return {"success": True, "message": "Histórico apagado"}

@app.post("/transcribe/")
async def transcribe_audio(file:UploadFile=File(...)):
    #validar formato
    if not is_valid_extension(file.filename):
        raise HTTPException(status_code=400, detail="Formato nao suportado")
    #nome unico
    filename=generate_unique_filename(file.filename)
    try:
        #guardar
        file_path=save_file(file,filename)
        #Transcrever
        result=transcriber.transcribe(file_path)
        
        #Guardar histórico
        add_transcription(file.filename, result["text"], result["language"])

        return {"success":True,
                "filename": file.filename,
                "text": result["text"],
                "language": result["language"]
                }
    except Exception as ex:
        raise HTTPException(status_code=500, detail=str(ex))
    finally:
        try:
            delete_file(file_path)
        except:
            pass
