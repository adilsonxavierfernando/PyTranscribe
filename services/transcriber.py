import whisper
class Transcriber:
    def __init__(self, model_size="base"):
        self.model=whisper.load_model(model_size)

    def transcribe(self, file_path:str) -> dict:
        print("Transcricao iniciada")
        result=self.model.transcribe(file_path)
        return {"text":result.get("text","").strip(), "language":result.get("language","unknown")}
        