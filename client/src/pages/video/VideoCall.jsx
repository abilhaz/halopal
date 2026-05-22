import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import useAuthStore from '../../store/authStore';
import api from '../../utils/api';
import { Avatar } from '../../components/ui/UI';
import styles from './VideoCall.module.css';
import toast from 'react-hot-toast';

export default function VideoCall() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { user } = useAuthStore();

  // call type: 'video' | 'audio'
  const callType = searchParams.get('type') === 'audio' ? 'audio' : 'video';

  const [partner, setPartner]       = useState(null);
  const [callState, setCallState]   = useState('idle'); // idle | calling | ringing | connected | ended
  const [isMuted, setIsMuted]       = useState(false);
  const [isCamOff, setIsCamOff]     = useState(callType === 'audio');
  const [isSpeaker, setIsSpeaker]   = useState(true);
  const [duration, setDuration]     = useState(0);
  const [incomingCall, setIncoming] = useState(null); // { from, offer, type }

  const localVideoRef  = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const localStreamRef = useRef(null);
  const timerRef       = useRef(null);
  const pcRef          = useRef(null);

  // ── Load partner ──────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/sessions');
        const session = data.sessions.find(s => s._id === sessionId);
        if (session) {
          const p = session.participants.find(p => p._id !== user?._id);
          setPartner(p);
          await api.put(`/sessions/${sessionId}`, { status: 'active' });
        } else {
          const { data: uData } = await api.get(`/users/${sessionId}`);
          setPartner(uData.user);
        }
      } catch {}
    };
    load();
    return () => {
      stopLocalStream();
      clearInterval(timerRef.current);
      pcRef.current?.close();
    };
  }, [sessionId]);

  // ── Socket events ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Incoming offer
    socket.on('call:offer', async ({ offer, from, callType: inType }) => {
      // Show incoming call UI instead of auto-answering
      setIncoming({ offer, from, type: inType || 'video' });
      setCallState('ringing');
    });

    socket.on('call:answer', async ({ answer }) => {
      await pcRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
      setCallState('connected');
      startTimer();
    });

    socket.on('call:ice-candidate', ({ candidate }) => {
      pcRef.current?.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    });

    socket.on('call:end', () => {
      endCall(false);
      toast('Partner ended the call', { icon: '📵' });
    });

    socket.on('call:reject', () => {
      setCallState('idle');
      stopLocalStream();
      pcRef.current?.close();
      toast('Call was declined', { icon: '📵' });
    });

    return () => {
      socket.off('call:offer');
      socket.off('call:answer');
      socket.off('call:ice-candidate');
      socket.off('call:end');
      socket.off('call:reject');
    };
  }, [socket, partner]);

  // ── WebRTC helpers ────────────────────────────────────────────────────────
  const createPeerConnection = (targetId) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
      ],
    });
    pc.onicecandidate = ({ candidate }) => {
      if (candidate && socket) socket.emit('call:ice-candidate', { candidate, to: targetId });
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = stream;
    };
    pc.onconnectionstatechange = () => {
      if (['disconnected','failed','closed'].includes(pc.connectionState)) {
        endCall(false);
      }
    };
    return pc;
  };

  const getLocalStream = async (audioOnly = false) => {
    const constraints = audioOnly
      ? { audio: true, video: false }
      : { audio: true, video: { width: 1280, height: 720, facingMode: 'user' } };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    localStreamRef.current = stream;
    if (localVideoRef.current && !audioOnly) localVideoRef.current.srcObject = stream;
    return stream;
  };

  const stopLocalStream = () => {
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    localStreamRef.current = null;
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
  };

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // ── Initiate call ─────────────────────────────────────────────────────────
  const startCall = async (type = callType) => {
    if (!partner || !socket) return toast.error('Cannot start the call');
    try {
      setCallState('calling');
      const audioOnly = type === 'audio';
      const stream = await getLocalStream(audioOnly);
      const pc = createPeerConnection(partner._id);
      pcRef.current = pc;
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('call:offer', { offer, to: partner._id, from: user._id, callType: type });
      startTimer();
    } catch {
      toast.error(callType === 'audio'
        ? 'Microphone access required'
        : 'Camera/microphone access required');
      setCallState('idle');
    }
  };

  // ── Answer incoming call ──────────────────────────────────────────────────
  const answerCall = async () => {
    if (!incomingCall || !socket) return;
    try {
      const audioOnly = incomingCall.type === 'audio';
      const pc = createPeerConnection(incomingCall.from);
      pcRef.current = pc;
      await pc.setRemoteDescription(new RTCSessionDescription(incomingCall.offer));
      const stream = await getLocalStream(audioOnly);
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('call:answer', { answer, to: incomingCall.from });
      setCallState('connected');
      setIsCamOff(audioOnly);
      setIncoming(null);
      startTimer();
    } catch {
      toast.error('Failed to answer call');
      rejectCall();
    }
  };

  // ── Reject incoming call ──────────────────────────────────────────────────
  const rejectCall = () => {
    if (incomingCall && socket) socket.emit('call:reject', { to: incomingCall.from });
    setIncoming(null);
    setCallState('idle');
  };

  // ── End call ──────────────────────────────────────────────────────────────
  const endCall = async (notify = true) => {
    setCallState('ended');
    clearInterval(timerRef.current);
    stopLocalStream();
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
    if (notify && socket && partner) socket.emit('call:end', { to: partner._id });
    try {
      await api.put(`/sessions/${sessionId}`, {
        status: 'completed',
        actualDuration: Math.round(duration / 60),
      });
    } catch {}
    setTimeout(() => navigate(-1), 2000);
  };

  // ── Controls ──────────────────────────────────────────────────────────────
  const toggleMute = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = isMuted; setIsMuted(!isMuted); }
  };

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) { track.enabled = isCamOff; setIsCamOff(!isCamOff); }
  };

  const toggleSpeaker = () => {
    // On mobile, this would use setSinkId — for now just toggle state
    setIsSpeaker(s => !s);
    toast(isSpeaker ? 'Switched to earpiece' : 'Switched to speaker', { icon: '🔊' });
  };

  const isAudioCall = callType === 'audio' || (incomingCall?.type === 'audio');
  const isConnectedAudio = callState === 'connected' && (isAudioCall || isCamOff);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className={`${styles.page} ${isAudioCall ? styles.audioMode : ''}`}>

      {/* Hidden audio element for remote stream */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} />

      {/* Remote video — hidden for audio-only calls */}
      {!isAudioCall && (
        <video ref={remoteVideoRef} className={styles.remoteVideo} autoPlay playsInline />
      )}

      {/* ── Audio call background ── */}
      {isAudioCall && callState !== 'idle' && (
        <div className={styles.audioBg}>
          <div className={styles.audioBgCircle1} />
          <div className={styles.audioBgCircle2} />
          <div className={styles.audioBgCircle3} />
        </div>
      )}

      {/* ── IDLE — choose call type ── */}
      {callState === 'idle' && (
        <div className={styles.waitScreen}>
          {partner && <Avatar src={partner.avatar} name={partner.name} size={96} />}
          <h2 className={styles.waitName}>{partner?.name}</h2>
          <p className={styles.waitSub}>
            {partner?.nativeLanguage} ↔ {partner?.learningLanguages?.[0]}
          </p>
          <div className={styles.callTypeRow}>
            <button className={styles.callTypeBtn} onClick={() => startCall('video')}>
              <span className={styles.callTypeIcon}>📹</span>
              <span className={styles.callTypeLabel}>Video Call</span>
            </button>
            <button className={`${styles.callTypeBtn} ${styles.callTypeBtnAudio}`} onClick={() => startCall('audio')}>
              <span className={styles.callTypeIcon}>📞</span>
              <span className={styles.callTypeLabel}>Voice Call</span>
            </button>
          </div>
        </div>
      )}

      {/* ── RINGING — incoming call ── */}
      {callState === 'ringing' && incomingCall && (
        <div className={styles.ringingScreen}>
          <div className={styles.ringingAvatar}>
            <Avatar src={partner?.avatar} name={partner?.name || 'Caller'} size={100} />
            <div className={styles.ringingRing} />
            <div className={styles.ringingRing2} />
          </div>
          <p className={styles.ringingType}>
            Incoming {incomingCall.type === 'audio' ? '📞 Voice' : '📹 Video'} Call
          </p>
          <h2 className={styles.waitName}>{partner?.name}</h2>
          <div className={styles.ringingActions}>
            <button className={styles.rejectBtn} onClick={rejectCall}>
              <span>📵</span>
              <span className={styles.ringingBtnLabel}>Decline</span>
            </button>
            <button className={styles.acceptBtn} onClick={answerCall}>
              <span>{incomingCall.type === 'audio' ? '📞' : '📹'}</span>
              <span className={styles.ringingBtnLabel}>Accept</span>
            </button>
          </div>
        </div>
      )}

      {/* ── CALLING — outgoing ringing ── */}
      {callState === 'calling' && (
        <div className={styles.callingScreen}>
          <div className={styles.callingAvatarWrap}>
            <Avatar src={partner?.avatar} name={partner?.name || ''} size={96} />
            <div className={styles.callingRing} />
          </div>
          <p className={styles.callingType}>{callType === 'audio' ? '📞 Voice Call' : '📹 Video Call'}</p>
          <p className={styles.callingText}>Calling {partner?.name}…</p>
          <p className={styles.callingHint}>Waiting for answer</p>
          <button className={styles.endBtn} onClick={() => endCall()}>
            <span>📵</span>
          </button>
        </div>
      )}

      {/* ── CONNECTED — in call ── */}
      {callState === 'connected' && (
        <>
          {/* Audio call avatar display */}
          {(isAudioCall || isCamOff) && (
            <div className={styles.audioCallCenter}>
              <div className={styles.audioCallAvatar}>
                <Avatar src={partner?.avatar} name={partner?.name || ''} size={110} />
                {/* Speaking animation */}
                <div className={styles.speakingRing} />
              </div>
              <h2 className={styles.audioCallName}>{partner?.name}</h2>
              <p className={styles.audioCallStatus}>
                {isAudioCall ? '📞 Voice Call' : '📹 Camera Off'} · {formatTime(duration)}
              </p>
            </div>
          )}

          {/* Local video PiP (video call only) */}
          {!isAudioCall && (
            <div className={styles.localVideoWrap}>
              <video ref={localVideoRef} className={styles.localVideo} autoPlay playsInline muted />
              {isCamOff && (
                <div className={styles.camOffOverlay}>
                  <Avatar src={user?.avatar} name={user?.name || ''} size={50} />
                </div>
              )}
            </div>
          )}

          {/* Timer badge */}
          <div className={styles.timer}>{formatTime(duration)}</div>

          {/* Controls */}
          <div className={styles.controls}>
            {/* Mute */}
            <div className={styles.ctrlItem}>
              <button
                className={`${styles.ctrlBtn} ${isMuted ? styles.ctrlBtnActive : ''}`}
                onClick={toggleMute}
              >
                {isMuted ? (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23M12 19v4M8 23h8"/>
                  </svg>
                ) : (
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
                  </svg>
                )}
              </button>
              <span className={styles.ctrlLabel}>{isMuted ? 'Unmute' : 'Mute'}</span>
            </div>

            {/* End call */}
            <div className={styles.ctrlItem}>
              <button className={styles.endBtn} onClick={() => endCall()}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07C9.44 17.29 7.76 15.19 6.12 12.5a19.79 19.79 0 0 1-3-8.63A2 2 0 0 1 5.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11z" transform="rotate(135 12 12)"/>
                </svg>
              </button>
              <span className={styles.ctrlLabel}>End</span>
            </div>

            {/* Camera toggle (video only) or Speaker toggle (audio) */}
            {!isAudioCall ? (
              <div className={styles.ctrlItem}>
                <button
                  className={`${styles.ctrlBtn} ${isCamOff ? styles.ctrlBtnActive : ''}`}
                  onClick={toggleCamera}
                >
                  {isCamOff ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="1" y1="1" x2="23" y2="23"/><path d="M21 21H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3m3-3h6l2 3h2a2 2 0 0 1 2 2v9.34m-7.72-2.06a4 4 0 1 1-5.56-5.56"/>
                    </svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
                    </svg>
                  )}
                </button>
                <span className={styles.ctrlLabel}>{isCamOff ? 'Cam On' : 'Cam Off'}</span>
              </div>
            ) : (
              <div className={styles.ctrlItem}>
                <button
                  className={`${styles.ctrlBtn} ${!isSpeaker ? styles.ctrlBtnActive : ''}`}
                  onClick={toggleSpeaker}
                >
                  {isSpeaker ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
                    </svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>
                    </svg>
                  )}
                </button>
                <span className={styles.ctrlLabel}>{isSpeaker ? 'Speaker' : 'Earpiece'}</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── ENDED ── */}
      {callState === 'ended' && (
        <div className={styles.endedScreen}>
          <div className={styles.endedIcon}>✅</div>
          <h2 className={styles.waitName}>Call Ended</h2>
          <p className={styles.waitSub}>Duration: {formatTime(duration)}</p>
        </div>
      )}

      {/* Back button */}
      <button className={styles.backBtn} onClick={() => navigate(-1)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
    </div>
  );
}
