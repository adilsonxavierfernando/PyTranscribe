const API_BASE = 'http://localhost:8000';

// --- UI Elements ---
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const uploadStatusText = document.getElementById('uploadStatusText');
const transcribeBtn = document.getElementById('transcribeBtn');
const recordBtn = document.getElementById('recordBtn');
const recordIcon = document.getElementById('recordIcon');
const recordStatus = document.getElementById('recordStatus');
const recordTime = document.getElementById('recordTime');
const ripple1 = document.getElementById('ripple1');
const ripple2 = document.getElementById('ripple2');
const resultArea = document.getElementById('resultArea');
const resultText = document.getElementById('resultText');
const langBadge = document.getElementById('langBadge');
const loadingOverlay = document.getElementById('loadingOverlay');
const historyList = document.getElementById('historyList');
const etaTimer = document.getElementById('etaTimer');
const aboutBtn = document.getElementById('aboutBtn');
const aboutModal = document.getElementById('aboutModal');
const closeAbout = document.getElementById('closeAbout');
const audioPreview = document.getElementById('audioPreview');
const newTranscriptionBtn = document.getElementById('newTranscriptionBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const confirmModal = document.getElementById('confirmModal');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

// --- State ---
let selectedFile = null;
let isRecording = false;
let mediaRecorder = null;
let audioChunks = [];
let recordingInterval = null;
let secondsRecorded = 0;

// --- Initialize ---
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
});

// --- Sidebar Logic ---
const openSidebar = document.getElementById('openSidebar');
const closeSidebarMobile = document.getElementById('closeSidebarMobile');
const historySidebar = document.getElementById('historySidebar');

openSidebar.addEventListener('click', () => {
    historySidebar.classList.remove('-translate-x-full');
});
closeSidebarMobile.addEventListener('click', () => {
    historySidebar.classList.add('-translate-x-full');
});

// --- Toast Logic ---
function showToast(title, message, isError = false) {
    const toast = document.getElementById('toast');
    const toastTitle = document.getElementById('toastTitle');
    const toastMsg = document.getElementById('toastMsg');
    const toastIcon = document.getElementById('toastIcon');

    toastTitle.textContent = title;
    toastMsg.textContent = message;
    
    if (isError) {
        toastIcon.className = 'fa-solid fa-circle-exclamation text-red-400 text-xl';
        toast.classList.replace('border-glassBorder', 'border-red-500/30');
    } else {
        toastIcon.className = 'fa-solid fa-check-circle text-green-400 text-xl';
        toast.classList.replace('border-red-500/30', 'border-glassBorder');
    }

    toast.classList.remove('translate-y-20', 'opacity-0');
    
    setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 4000);
}

// --- File Handling (Upload & Drag/Drop) ---
function handleFileSelect(file) {
    if (!file) return;
    
    // Validar tipo
    const validTypes = ['audio/wav', 'audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(wav|mp3|ogg|m4a)$/i)) {
        showToast('Formato Inválido', 'Apenas ficheiros de áudio são permitidos.', true);
        return;
    }

    selectedFile = file;
    uploadStatusText.innerHTML = `<span class="text-neonCyan font-bold">${file.name}</span> <br> <span class="text-xs text-gray-500">${(file.size / 1024 / 1024).toFixed(2)} MB</span>`;
    
    audioPreview.classList.add('hidden');
    audioPreview.src = '';

    // Reset Record State se houver
    if (isRecording) stopRecording();
    
    enableTranscribeBtn();
}

fileInput.addEventListener('change', (e) => {
    handleFileSelect(e.target.files[0]);
});

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('border-neonCyan', 'bg-neonCyan/10');
});
dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropZone.classList.remove('border-neonCyan', 'bg-neonCyan/10');
});
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('border-neonCyan', 'bg-neonCyan/10');
    if (e.dataTransfer.files.length) {
        handleFileSelect(e.dataTransfer.files[0]);
    }
});

// --- Audio Recording Logic ---
recordBtn.addEventListener('click', async () => {
    if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
});

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunks.push(e.data);
        };

        mediaRecorder.onstop = () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
            selectedFile = new File([audioBlob], `gravação_${Date.now()}.wav`, { type: 'audio/wav' });
            
            // UI visual update
            uploadStatusText.innerHTML = `<span class="text-neonCyan font-bold">Áudio de Microfone Capturado</span>`;
            
            // Audio preview
            audioPreview.src = URL.createObjectURL(audioBlob);
            audioPreview.classList.remove('hidden');

            enableTranscribeBtn();
        };

        mediaRecorder.start();
        isRecording = true;
        
        audioPreview.classList.add('hidden');
        audioPreview.src = '';
        
        // UI Updates
        recordIcon.classList.replace('fa-microphone', 'fa-stop');
        recordIcon.classList.add('text-neonViolet');
        recordBtn.classList.add('border-neonViolet', 'shadow-glowViolet');
        recordStatus.innerHTML = '<span class="text-neonViolet animate-pulse font-bold">A Gravar...</span>';
        
        ripple1.classList.add('animate-ripple');
        ripple2.classList.add('animate-ripple-delayed');
        
        recordTime.classList.remove('hidden');
        secondsRecorded = 0;
        recordTime.textContent = '00:00';
        recordingInterval = setInterval(() => {
            secondsRecorded++;
            const m = String(Math.floor(secondsRecorded / 60)).padStart(2, '0');
            const s = String(secondsRecorded % 60).padStart(2, '0');
            recordTime.textContent = `${m}:${s}`;
        }, 1000);

    } catch (err) {
        showToast('Erro de Microfone', 'Por favor, conceda as permissões de gravação ao navegador.', true);
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(t => t.stop());
    }
    isRecording = false;
    clearInterval(recordingInterval);
    
    // UI Updates
    recordIcon.classList.replace('fa-stop', 'fa-microphone');
    recordIcon.classList.remove('text-neonViolet');
    recordBtn.classList.remove('border-neonViolet', 'shadow-glowViolet');
    recordStatus.textContent = 'Áudio Gravado Prontos';
    
    ripple1.classList.remove('animate-ripple');
    ripple2.classList.remove('animate-ripple-delayed');
}

// --- Submit & API Call ---
function enableTranscribeBtn() {
    transcribeBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    transcribeBtn.removeAttribute('disabled');
}

transcribeBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('file', selectedFile);

    // Show Loading
    loadingOverlay.classList.remove('opacity-0', 'pointer-events-none');
    resultArea.classList.add('hidden');

    // ETA Logic
    etaTimer.classList.remove('hidden');
    etaTimer.textContent = 'Calculando tempo estimado...';
    
    const audioObj = document.createElement('audio');
    audioObj.src = URL.createObjectURL(selectedFile);
    audioObj.onloadedmetadata = () => {
        let estimatedSeconds = Math.max(3, Math.floor(audioObj.duration * 0.75));
        
        window.etaInterval = setInterval(() => {
            estimatedSeconds--;
            if (estimatedSeconds <= 0) {
                etaTimer.textContent = "A finalizar processamento...";
                clearInterval(window.etaInterval);
            } else {
                etaTimer.textContent = `Tempo estimado: ~${estimatedSeconds} s`;
            }
        }, 1000);
    };

    try {
        const response = await fetch(`${API_BASE}/transcribe/`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('Falha na resposta do servidor.');
        }

        const data = await response.json();
        
        if (data.success) {
            showResult(data.text, data.language);
            showToast('Sucesso', 'Áudio transcrito com genialidade!');
            loadHistory(); // Refresh history
        } else {
            throw new Error(data.message || 'Erro inesperado.');
        }
    } catch (error) {
        showToast('Erro na Transcrição', error.message, true);
    } finally {
        clearInterval(window.etaInterval);
        etaTimer.classList.add('hidden');
        loadingOverlay.classList.add('opacity-0', 'pointer-events-none');
    }
});

function showResult(text, language) {
    resultText.innerHTML = text;
    langBadge.textContent = language.toUpperCase();
    resultArea.classList.remove('hidden');
    
    // Scroll into view gently
    resultArea.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

// Copy to clipboard
document.getElementById('copyBtn').addEventListener('click', () => {
    const text = resultText.textContent;
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copiado', 'Texto copiado para a área de transferência.');
    });
});

// --- Fetch History ---
async function loadHistory() {
    try {
        const res = await fetch(`${API_BASE}/history/`);
        if (!res.ok) return;
        
        const data = await res.json();
        renderHistory(data);
    } catch (e) {
        console.log("Erro ao carregar histórico: ", e);
    }
}

function renderHistory(items) {
    if (items.length === 0) {
        historyList.innerHTML = `<div class="text-center text-sm text-gray-500 mt-10"><i class="fa-solid fa-box-open mb-2 text-2xl"></i><br>Nenhum histórico encontrado.</div>`;
        clearHistoryBtn.classList.add('hidden');
        return;
    }
    
    clearHistoryBtn.classList.remove('hidden');

    historyList.innerHTML = items.map(item => `
        <div class="p-3 bg-darkPanel/50 border border-glassBorder rounded-lg cursor-pointer hover:border-neonCyan/50 transition-colors" onclick="loadFromHistory('${item.language}', \`${item.text.replace(/`/g, "'")}\`)">
            <div class="flex justify-between items-center mb-1">
                <span class="text-xs font-semibold text-neonCyan truncate max-w-[150px]">${item.filename}</span>
                <span class="text-[10px] text-gray-500">${new Date(item.timestamp).toLocaleDateString()}</span>
            </div>
            <p class="text-xs text-gray-300 line-clamp-2">${item.text}</p>
        </div>
    `).join('');
}

// Available globally so inline onclick works
window.loadFromHistory = (lang, text) => {
    showResult(text, lang);
    showToast('Carregado', 'Histórico carregado no painel.');
    if (window.innerWidth < 768) {
        historySidebar.classList.add('-translate-x-full');
    }
};

// --- Extra Interactions ---
aboutBtn.addEventListener('click', () => aboutModal.classList.remove('opacity-0', 'pointer-events-none'));
closeAbout.addEventListener('click', () => aboutModal.classList.add('opacity-0', 'pointer-events-none'));

clearHistoryBtn.addEventListener('click', () => {
    confirmModal.classList.remove('opacity-0', 'pointer-events-none');
});

cancelDeleteBtn.addEventListener('click', () => {
    confirmModal.classList.add('opacity-0', 'pointer-events-none');
});

confirmDeleteBtn.addEventListener('click', async () => {
    confirmModal.classList.add('opacity-0', 'pointer-events-none');
    try {
        const res = await fetch(`${API_BASE}/history/`, { method: 'DELETE' });
        if(res.ok) {
            showToast('Apagado', 'O histórico foi limpo.');
            loadHistory();
        }
    } catch(e) {}
});

newTranscriptionBtn.addEventListener('click', () => {
    selectedFile = null;
    uploadStatusText.innerHTML = 'Clique para selecionar';
    audioPreview.classList.add('hidden');
    audioPreview.src = '';
    resultArea.classList.add('hidden');
    transcribeBtn.classList.add('opacity-50', 'cursor-not-allowed');
    transcribeBtn.setAttribute('disabled', 'true');
    recordTime.classList.add('hidden');
    recordStatus.textContent = 'Pressione para Falar';
    resultText.innerHTML = '';
});
