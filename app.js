class AttendanceSystem {
    constructor() {
        this.stream = null;
        this.attendanceRecords = [];
        this.isVideoPlaying = false;
        
        // DOM elements
        this.videoElement = document.getElementById('videoElement');
        this.photoCanvas = document.getElementById('photoCanvas');
        this.nameInput = document.getElementById('nameInput');
        this.startCameraBtn = document.getElementById('startCameraBtn');
        this.markAttendanceBtn = document.getElementById('markAttendanceBtn');
        this.cameraStatus = document.getElementById('cameraStatus');
        this.capturedPhotoPreview = document.getElementById('capturedPhotoPreview');
        this.previewImage = document.getElementById('previewImage');
        this.attendanceList = document.getElementById('attendanceList');
        this.totalRecords = document.getElementById('totalRecords');
        this.todayRecords = document.getElementById('todayRecords');
        this.successModal = document.getElementById('successModal');
        this.closeModalBtn = document.getElementById('closeModalBtn');
        
        this.initializeEventListeners();
        this.updateStatistics();
        this.showStatus('Enter your name and click "Start Camera" to begin.', 'info');
    }
    
    initializeEventListeners() {
        this.startCameraBtn.addEventListener('click', () => this.handleCameraToggle());
        this.markAttendanceBtn.addEventListener('click', () => this.markAttendance());
        this.closeModalBtn.addEventListener('click', () => this.hideModal());
        this.nameInput.addEventListener('input', () => this.validateInput());
        
        // Close modal when clicking outside
        this.successModal.addEventListener('click', (e) => {
            if (e.target === this.successModal) {
                this.hideModal();
            }
        });
        
        // Handle escape key for modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !this.successModal.classList.contains('hidden')) {
                this.hideModal();
            }
        });
    }
    
    handleCameraToggle() {
        if (this.isVideoPlaying) {
            this.stopCamera();
        } else {
            this.startCamera();
        }
    }
    
    async startCamera() {
        try {
            // Check browser support first
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Camera not supported by this browser. Please use a modern browser like Chrome, Firefox, or Safari.');
            }
            
            this.showStatus('Requesting camera access... Please allow camera permission.', 'info');
            this.startCameraBtn.classList.add('loading');
            this.startCameraBtn.disabled = true;
            
            const constraints = {
                video: {
                    width: { ideal: 640, max: 1280 },
                    height: { ideal: 480, max: 720 },
                    facingMode: 'user'
                },
                audio: false
            };
            
            // Request camera access
            this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            
            // Set video source
            this.videoElement.srcObject = this.stream;
            
            // Wait for video to be ready
            await new Promise((resolve, reject) => {
                this.videoElement.onloadedmetadata = () => {
                    this.videoElement.play()
                        .then(() => {
                            this.isVideoPlaying = true;
                            this.showStatus('Camera started successfully! Position yourself and click "Mark Attendance".', 'success');
                            this.updateButtonStates();
                            resolve();
                        })
                        .catch(reject);
                };
                
                this.videoElement.onerror = () => {
                    reject(new Error('Failed to load video stream'));
                };
                
                // Timeout after 10 seconds
                setTimeout(() => {
                    reject(new Error('Camera initialization timeout'));
                }, 10000);
            });
            
        } catch (error) {
            console.error('Error accessing camera:', error);
            this.handleCameraError(error);
            this.resetCameraButton();
        }
    }
    
    stopCamera() {
        try {
            if (this.stream) {
                this.stream.getTracks().forEach(track => {
                    track.stop();
                });
                this.stream = null;
            }
            
            this.videoElement.srcObject = null;
            this.isVideoPlaying = false;
            
            this.showStatus('Camera stopped.', 'info');
            this.updateButtonStates();
            
        } catch (error) {
            console.error('Error stopping camera:', error);
            this.showStatus('Error stopping camera.', 'error');
        }
    }
    
    updateButtonStates() {
        // Update camera button
        this.startCameraBtn.classList.remove('loading');
        this.startCameraBtn.disabled = false;
        
        if (this.isVideoPlaying) {
            this.startCameraBtn.textContent = 'Stop Camera';
            this.startCameraBtn.className = 'btn btn--secondary';
        } else {
            this.startCameraBtn.textContent = 'Start Camera';
            this.startCameraBtn.className = 'btn btn--primary';
        }
        
        // Update mark attendance button
        const nameValid = this.validateInput();
        this.markAttendanceBtn.disabled = !this.isVideoPlaying || !nameValid;
    }
    
    resetCameraButton() {
        this.startCameraBtn.classList.remove('loading');
        this.startCameraBtn.disabled = false;
        this.startCameraBtn.textContent = 'Start Camera';
        this.startCameraBtn.className = 'btn btn--primary';
        this.markAttendanceBtn.disabled = true;
    }
    
    handleCameraError(error) {
        let message = 'Camera Error: ';
        
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            message += 'Camera permission denied. Please refresh the page and allow camera access.';
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            message += 'No camera found. Please connect a camera and try again.';
        } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            message += 'Camera is being used by another application. Please close other apps and try again.';
        } else if (error.name === 'NotSupportedError') {
            message += 'Camera not supported by this browser. Please use Chrome, Firefox, or Safari.';
        } else if (error.message.includes('timeout')) {
            message += 'Camera initialization timeout. Please try again.';
        } else {
            message += error.message || 'Unknown camera error. Please try again.';
        }
        
        this.showStatus(message, 'error');
    }
    
    validateInput() {
        const name = this.nameInput.value.trim();
        const isValid = name.length >= 2;
        
        this.updateButtonStates();
        
        return isValid;
    }
    
    async markAttendance() {
        const name = this.nameInput.value.trim();
        
        // Validate input
        if (!this.validateInput()) {
            this.showStatus('Please enter your name (minimum 2 characters).', 'error');
            this.nameInput.focus();
            return;
        }
        
        // Check camera status
        if (!this.isVideoPlaying || !this.stream) {
            this.showStatus('Please start the camera first.', 'error');
            return;
        }
        
        try {
            this.markAttendanceBtn.classList.add('loading');
            this.markAttendanceBtn.disabled = true;
            this.showStatus('Capturing photo...', 'info');
            
            // Small delay to ensure UI updates
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Capture photo
            const photoDataURL = this.capturePhoto();
            
            if (!photoDataURL || photoDataURL === 'data:,') {
                throw new Error('Failed to capture photo from camera');
            }
            
            // Create attendance record
            const attendanceRecord = {
                id: this.generateId(),
                name: name,
                date: this.getCurrentDate(),
                time: this.getCurrentTime(),
                photoDataURL: photoDataURL,
                timestamp: new Date().toISOString()
            };
            
            // Add to records
            this.attendanceRecords.unshift(attendanceRecord);
            
            // Update UI
            this.displayCapturedPhoto(photoDataURL);
            this.renderAttendanceRecords();
            this.updateStatistics();
            this.showModal();
            this.clearForm();
            
            this.showStatus(`Attendance marked successfully for ${name}!`, 'success');
            
        } catch (error) {
            console.error('Error marking attendance:', error);
            this.showStatus(`Error capturing photo: ${error.message}. Please try again.`, 'error');
        } finally {
            this.markAttendanceBtn.classList.remove('loading');
            this.updateButtonStates();
        }
    }
    
    capturePhoto() {
        try {
            const canvas = this.photoCanvas;
            const ctx = canvas.getContext('2d');
            
            if (!this.videoElement.videoWidth || !this.videoElement.videoHeight) {
                throw new Error('Video not ready for capture');
            }
            
            // Set canvas dimensions to match video
            canvas.width = this.videoElement.videoWidth;
            canvas.height = this.videoElement.videoHeight;
            
            // Draw video frame to canvas
            ctx.drawImage(this.videoElement, 0, 0, canvas.width, canvas.height);
            
            // Convert to data URL with good quality
            return canvas.toDataURL('image/jpeg', 0.85);
            
        } catch (error) {
            console.error('Error in capturePhoto:', error);
            throw new Error('Failed to capture photo from video');
        }
    }
    
    displayCapturedPhoto(photoDataURL) {
        this.previewImage.src = photoDataURL;
        this.previewImage.onload = () => {
            this.capturedPhotoPreview.classList.remove('hidden');
        };
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    getCurrentDate() {
        return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD format
    }
    
    getCurrentTime() {
        return new Date().toLocaleTimeString('en-GB', { hour12: false }); // HH:MM:SS format
    }
    
    renderAttendanceRecords() {
        if (this.attendanceRecords.length === 0) {
            this.attendanceList.innerHTML = `
                <div class="empty-state">
                    <p>No attendance records yet. Start by marking your first attendance!</p>
                </div>
            `;
            return;
        }
        
        const recordsHTML = this.attendanceRecords.map(record => `
            <div class="attendance-record">
                <img src="${record.photoDataURL}" alt="${record.name}" class="record-photo" loading="lazy">
                <div class="record-info">
                    <div class="record-name">${this.escapeHtml(record.name)}</div>
                    <div class="record-timestamp">
                        <span>📅 ${record.date}</span>
                        <span>🕐 ${record.time}</span>
                    </div>
                </div>
                <div class="record-id">#${record.id.substr(-6)}</div>
            </div>
        `).join('');
        
        this.attendanceList.innerHTML = recordsHTML;
    }
    
    updateStatistics() {
        const total = this.attendanceRecords.length;
        const today = this.attendanceRecords.filter(record => 
            record.date === this.getCurrentDate()
        ).length;
        
        this.totalRecords.textContent = total;
        this.todayRecords.textContent = today;
    }
    
    showStatus(message, type = 'info') {
        this.cameraStatus.textContent = message;
        this.cameraStatus.className = `status-message ${type}`;
        
        // Auto-hide success messages after 4 seconds
        if (type === 'success') {
            setTimeout(() => {
                if (this.cameraStatus.classList.contains('success')) {
                    this.cameraStatus.textContent = '';
                    this.cameraStatus.className = 'status-message';
                }
            }, 4000);
        }
    }
    
    showModal() {
        this.successModal.classList.remove('hidden');
        this.closeModalBtn.focus();
        
        // Auto-close modal after 3 seconds
        setTimeout(() => {
            if (!this.successModal.classList.contains('hidden')) {
                this.hideModal();
            }
        }, 3000);
    }
    
    hideModal() {
        this.successModal.classList.add('hidden');
        this.nameInput.focus();
    }
    
    clearForm() {
        this.nameInput.value = '';
        this.validateInput();
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Cleanup when page unloads
    cleanup() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
        }
    }
}

// Initialize the attendance system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.attendanceSystem = new AttendanceSystem();
    
    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (window.attendanceSystem) {
            window.attendanceSystem.cleanup();
        }
    });
    
    // Handle visibility change (when user switches tabs/minimizes)
    document.addEventListener('visibilitychange', () => {
        if (window.attendanceSystem && window.attendanceSystem.videoElement) {
            if (document.hidden && window.attendanceSystem.stream) {
                // Pause video when tab is not visible (optional)
                window.attendanceSystem.videoElement.pause();
            } else if (!document.hidden && window.attendanceSystem.stream) {
                // Resume video when tab becomes visible
                window.attendanceSystem.videoElement.play().catch(console.error);
            }
        }
    });
});