class WebRTCCall {
    constructor(socket, isVideo = false) {
        this.socket = socket;
        this.isVideo = isVideo;
        this.peerConnection = null;
        this.localStream = null;
        this.remoteStream = null;
        this.isInitiator = false;
        this.remotePeerId = null;
        
        this.config = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };
        
        this.setupSocketListeners();
    }

    setupSocketListeners() {
        this.socket.on('call:offer', async (data) => {
            await this.handleOffer(data);
        });

        this.socket.on('call:answer', async (data) => {
            await this.handleAnswer(data);
        });

        this.socket.on('call:ice-candidate', async (data) => {
            await this.handleIceCandidate(data);
        });

        this.socket.on('call:end', () => {
            this.endCall();
        });
    }

    async startCall(remotePeerId, isVideo = false) {
        this.isInitiator = true;
        this.remotePeerId = remotePeerId;
        this.isVideo = isVideo;

        try {
            await this.initializeMedia();
            await this.createPeerConnection();
            
            const offer = await this.peerConnection.createOffer();
            await this.peerConnection.setLocalDescription(offer);
            
            this.socket.emit('call:offer', {
                to: remotePeerId,
                offer: offer,
                isVideo: isVideo
            });
            
            this.showCallUI(true);
        } catch (err) {
            console.error('Error starting call:', err);
            showNotification('❌ Ошибка начала звонка', 'error');
        }
    }

    async handleOffer(data) {
        this.remotePeerId = data.from;
        this.isVideo = data.isVideo;
        
        const accept = confirm(`Входящий ${data.isVideo ? 'видео' : 'аудио'} звонок. Принять?`);
        
        if (!accept) {
            this.socket.emit('call:reject', { to: data.from });
            return;
        }

        try {
            await this.initializeMedia();
            await this.createPeerConnection();
            
            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.offer));
            
            const answer = await this.peerConnection.createAnswer();
            await this.peerConnection.setLocalDescription(answer);
            
            this.socket.emit('call:answer', {
                to: data.from,
                answer: answer
            });
            
            this.showCallUI(false);
        } catch (err) {
            console.error('Error handling offer:', err);
            showNotification('❌ Ошибка принятия звонка', 'error');
        }
    }

    async handleAnswer(data) {
        try {
            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer));
        } catch (err) {
            console.error('Error handling answer:', err);
        }
    }

    async handleIceCandidate(data) {
        try {
            if (this.peerConnection) {
                await this.peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
            }
        } catch (err) {
            console.error('Error handling ICE candidate:', err);
        }
    }

    async initializeMedia() {
        const constraints = {
            audio: true,
            video: this.isVideo ? { width: 1280, height: 720 } : false
        };

        try {
            this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
            return this.localStream;
        } catch (err) {
            console.error('Error accessing media devices:', err);
            throw err;
        }
    }

    async createPeerConnection() {
        this.peerConnection = new RTCPeerConnection(this.config);

        this.localStream.getTracks().forEach(track => {
            this.peerConnection.addTrack(track, this.localStream);
        });

        this.peerConnection.ontrack = (event) => {
            this.remoteStream = event.streams[0];
            this.updateRemoteVideo();
        };

        this.peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                this.socket.emit('call:ice-candidate', {
                    to: this.remotePeerId,
                    candidate: event.candidate
                });
            }
        };

        this.peerConnection.onconnectionstatechange = () => {
            if (this.peerConnection.connectionState === 'disconnected') {
                this.endCall();
            }
        };
    }

    showCallUI(isInitiator) {
        const callModal = document.createElement('div');
        callModal.id = 'callModal';
        callModal.className = 'call-modal';
        callModal.innerHTML = `
            <div class="call-container">
                <div class="call-header">
                    <h3>${this.isVideo ? 'Видео' : 'Аудио'} звонок</h3>
                    <span class="call-status">${isInitiator ? 'Звоним...' : 'Подключено'}</span>
                </div>
                <div class="call-videos">
                    ${this.isVideo ? `
                        <video id="remoteVideo" autoplay playsinline></video>
                        <video id="localVideo" autoplay playsinline muted></video>
                    ` : `
                        <div class="audio-call-avatar">
                            <div class="pulse-ring"></div>
                            <div class="avatar-large"></div>
                        </div>
                    `}
                </div>
                <div class="call-controls">
                    <button class="call-btn mute-btn" id="muteBtn">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                            <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
                        </svg>
                    </button>
                    ${this.isVideo ? `
                        <button class="call-btn video-btn" id="videoBtn">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
                            </svg>
                        </button>
                    ` : ''}
                    <button class="call-btn end-btn" id="endCallBtn">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(callModal);

        if (this.isVideo) {
            document.getElementById('localVideo').srcObject = this.localStream;
        }

        document.getElementById('muteBtn').addEventListener('click', () => this.toggleMute());
        if (this.isVideo) {
            document.getElementById('videoBtn').addEventListener('click', () => this.toggleVideo());
        }
        document.getElementById('endCallBtn').addEventListener('click', () => this.endCall());
    }

    updateRemoteVideo() {
        if (this.isVideo) {
            const remoteVideo = document.getElementById('remoteVideo');
            if (remoteVideo) {
                remoteVideo.srcObject = this.remoteStream;
            }
        }
    }

    toggleMute() {
        const audioTrack = this.localStream.getAudioTracks()[0];
        audioTrack.enabled = !audioTrack.enabled;
        const btn = document.getElementById('muteBtn');
        btn.classList.toggle('muted');
    }

    toggleVideo() {
        const videoTrack = this.localStream.getVideoTracks()[0];
        videoTrack.enabled = !videoTrack.enabled;
        const btn = document.getElementById('videoBtn');
        btn.classList.toggle('disabled');
    }

    endCall() {
        if (this.peerConnection) {
            this.peerConnection.close();
            this.peerConnection = null;
        }

        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }

        this.socket.emit('call:end', { to: this.remotePeerId });

        const callModal = document.getElementById('callModal');
        if (callModal) {
            callModal.remove();
        }

        showNotification('Звонок завершен', 'info');
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WebRTCCall;
}
