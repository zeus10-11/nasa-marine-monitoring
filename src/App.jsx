import React, { useEffect, useRef, useState, useCallback } from "react";
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, 
  ResponsiveContainer, Legend, AreaChart, Area 
} from "recharts";
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import ActualFishDetector from './ActualFishDetector';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export default function App() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const captureCanvasRef = useRef(null);
  const [gyro, setGyro] = useState({ x: 0, y: 0, z: 0 });
  const [temperatureData, setTemperatureData] = useState([]);
  const [pressureData, setPressureData] = useState([]);
  const [soundData, setSoundData] = useState([]);
  const [gyroData, setGyroData] = useState([]);
  const [allSensorData, setAllSensorData] = useState([]);
  const [location] = useState({ lat: 9.592, lng: 76.522 }); // Alappuzha, Kerala
  const [currentTemp, setCurrentTemp] = useState(0);
  const [currentPressure, setCurrentPressure] = useState(0);
  const [currentSound, setCurrentSound] = useState(0);
  const [wsStatus, setWsStatus] = useState("Connecting...");
  const [detections, setDetections] = useState([]);
  const [model, setModel] = useState(null);
  const [fishCount, setFishCount] = useState(0);
  const [totalFishDetected, setTotalFishDetected] = useState(0);
  const [capturedImages, setCapturedImages] = useState([]);
  const [lastDetectionTime, setLastDetectionTime] = useState(0);
  
  // Camera selection states
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState(null);
  const [currentStream, setCurrentStream] = useState(null);

  // Load Actual Fish Detection Model (COCO-SSD based)
  useEffect(() => {
    const loadModel = async () => {
      try {
        const fishDetector = new ActualFishDetector();
        await fishDetector.loadModel();
        setModel(fishDetector);
        console.log("✅ Actual Fish Detection Model loaded and ready!");
      } catch (err) {
        console.error("❌ Error loading fish detection model:", err);
      }
    };
    loadModel();
  }, []);

  // Camera switching function
  const switchCamera = useCallback(async (deviceId) => {
    try {
      // Stop current stream if it exists
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          width: 640,
          height: 480
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCurrentStream(stream);
        setSelectedCameraId(deviceId);
        
        const selectedCamera = availableCameras.find(cam => cam.deviceId === deviceId);
        console.log('✅ Camera switched to:', selectedCamera ? selectedCamera.label : 'Default camera');
      }
    } catch (err) {
      console.error("❌ Camera switch error:", err);
    }
  }, [currentStream, availableCameras]);

  // camera - prioritize USB cameras over built-in cameras with selection support
  useEffect(() => {
    const initCamera = async () => {
      try {
        // First, get list of available video devices
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(device => device.kind === 'videoinput');
        
        // Store available cameras for the selector
        setAvailableCameras(videoDevices);
        
        console.log('📹 Available cameras:', videoDevices.map((d, i) => `${i}: ${d.label}`));
        
        // Smart USB camera detection - look for USB camera keywords in labels
        let usbCamera = null;
        const usbKeywords = ['usb', 'webcam', 'external', 'logitech', 'microsoft', 'hp', 'dell', 'generic'];
        
        // First, try to find an obvious USB camera by label
        usbCamera = videoDevices.find(device => {
          const label = device.label.toLowerCase();
          return usbKeywords.some(keyword => label.includes(keyword)) && 
                 !label.includes('integrated') && 
                 !label.includes('built-in') &&
                 !label.includes('facetime');
        });
        
        // If no obvious USB camera found, use device 1 (second camera) as fallback
        if (!usbCamera && videoDevices.length > 1) {
          usbCamera = videoDevices[1];
        }
        
        // Use the detected USB camera, or fallback to default
        const deviceId = usbCamera ? usbCamera.deviceId : undefined;
        
        console.log('🎯 Selected camera:', usbCamera ? `${usbCamera.label} (USB Priority)` : 'Default camera');
        
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            deviceId: deviceId ? { exact: deviceId } : undefined,
            width: 640, 
            height: 480 
          } 
        });
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCurrentStream(stream);
          setSelectedCameraId(deviceId);
          console.log('✅ Camera initialized:', usbCamera ? `USB Camera: ${usbCamera.label}` : 'Default camera');
        }
      } catch (err) {
        console.error("❌ Camera error:", err);
        // Fallback to default camera if USB camera fails
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { width: 640, height: 480 } 
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setCurrentStream(stream);
            console.log('✅ Using fallback default camera');
          }
        } catch (fallbackErr) {
          console.error("❌ Fallback camera error:", fallbackErr);
        }
      }
    };
    
    initCamera();
  }, []);

  // Capture image when fish is detected
  const captureImage = useCallback(() => {
    if (videoRef.current && captureCanvasRef.current) {
      const canvas = captureCanvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      
      // Draw detection boxes on the captured image
      if (canvasRef.current) {
        ctx.drawImage(canvasRef.current, 0, 0);
      }
      
      const imageData = canvas.toDataURL('image/png');
      const timestamp = new Date().toLocaleString();
      
      setCapturedImages(prev => [...prev, {
        id: Date.now(),
        timestamp,
        imageData,
        fishCount: detections.length
      }].slice(-10)); // Keep last 10 images
      
      return imageData;
    }
    return null;
  }, [detections]);

  // Real Fish Detection function
  const detectFish = useCallback(async () => {
    if (model && videoRef.current && canvasRef.current && videoRef.current.readyState === 4) {
      try {
        // Use the Real Fish Detector
        const fishDetections = await model.detect(videoRef.current);
        
        if (fishDetections.length > 0) {
          console.log(`🐟 FISH FOUND! Count: ${fishDetections.length}`, fishDetections);
        }
        
        setDetections(fishDetections);
        setFishCount(fishDetections.length);
        
        // Auto-capture image when fish detected (max once every 3 seconds)
        const now = Date.now();
        if (fishDetections.length > 0 && now - lastDetectionTime > 3000) {
          setLastDetectionTime(now);
          setTotalFishDetected(prev => prev + fishDetections.length);
          captureImage();
          console.log(`� Image captured! Total fish detected: ${fishDetections.length}`);
        }
        
        // Draw bounding boxes
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        fishDetections.forEach(prediction => {
          const [x, y, width, height] = prediction.bbox;
          
          // Draw box with glow effect
          ctx.shadowBlur = 15;
          ctx.shadowColor = '#10b981';
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, width, height);
          
          // Draw corner accents
          const cornerLength = 20;
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          // Top-left
          ctx.beginPath();
          ctx.moveTo(x, y + cornerLength);
          ctx.lineTo(x, y);
          ctx.lineTo(x + cornerLength, y);
          ctx.stroke();
          // Top-right
          ctx.beginPath();
          ctx.moveTo(x + width - cornerLength, y);
          ctx.lineTo(x + width, y);
          ctx.lineTo(x + width, y + cornerLength);
          ctx.stroke();
          // Bottom-left
          ctx.beginPath();
          ctx.moveTo(x, y + height - cornerLength);
          ctx.lineTo(x, y + height);
          ctx.lineTo(x + cornerLength, y + height);
          ctx.stroke();
          // Bottom-right
          ctx.beginPath();
          ctx.moveTo(x + width - cornerLength, y + height);
          ctx.lineTo(x + width, y + height);
          ctx.lineTo(x + width, y + height - cornerLength);
          ctx.stroke();
          
          // Draw label background
          ctx.shadowBlur = 0;
          const text = `🐟 ${prediction.class} ${prediction.confidence}%`;
          ctx.font = 'bold 18px Inter, Arial';
          const textWidth = ctx.measureText(text).width;
        
          // Gradient background for label
          const gradient = ctx.createLinearGradient(x, y - 30, x + textWidth + 20, y);
          gradient.addColorStop(0, '#10b981');
          gradient.addColorStop(1, '#059669');
          ctx.fillStyle = gradient;
          ctx.fillRect(x, y - 30, textWidth + 20, 30);
          
          // Draw label text
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 16px Inter, Arial';
          ctx.fillText(text, x + 10, y - 10);
        });
      } catch (error) {
        console.error('❌ Fish detection error:', error);
      }
    }
  }, [model, lastDetectionTime, captureImage]);

  // Run detection every 500ms
  useEffect(() => {
    const interval = setInterval(() => {
      detectFish();
    }, 500);
    return () => clearInterval(interval);
  }, [detectFish]);

  // Export data to Excel
  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();
    
    // Sensor Data Sheet
    const sensorWS = XLSX.utils.json_to_sheet(allSensorData);
    XLSX.utils.book_append_sheet(wb, sensorWS, "Sensor Data");
    
    // Fish Detection Summary
    const fishSummary = [{
      'Total Fish Detected': totalFishDetected,
      'Current Fish Count': fishCount,
      'Images Captured': capturedImages.length,
      'Session Duration': `${Math.floor(allSensorData.length / 60)} minutes`,
      'Location': `${location.lat}°N, ${location.lng}°E`
    }];
    const summaryWS = XLSX.utils.json_to_sheet(fishSummary);
    XLSX.utils.book_append_sheet(wb, summaryWS, "Detection Summary");
    
    // Generate file
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const fileName = `AquaSense_Data_${new Date().toISOString().split('T')[0]}.xlsx`;
    saveAs(data, fileName);
  };

  // Download captured image
  const downloadImage = (imageData, timestamp) => {
    const link = document.createElement('a');
    link.href = imageData;
    link.download = `Fish_Detection_${timestamp.replace(/[/:]/g, '-')}.png`;
    link.click();
  };

  // websocket
  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    ws.onopen = () => {
      console.log("WS connected");
      setWsStatus("Connected");
    };
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        const timestamp = new Date().toLocaleTimeString();
        const fullTimestamp = new Date().toLocaleString();
        
        // update states
        setGyro({ 
          x: data.gyroX?.toFixed(2), 
          y: data.gyroY?.toFixed(2), 
          z: data.gyroZ?.toFixed(2) 
        });
        
        setCurrentTemp(Number(data.temperature));
        setCurrentPressure(Number(data.pressure));
        setCurrentSound(Number(data.sound));
        
        // Store all sensor data for Excel export
        const sensorRecord = {
          timestamp: fullTimestamp,
          temperature: Number(data.temperature),
          pressure: Number(data.pressure),
          sound: Number(data.sound),
          gyroX: Number(data.gyroX),
          gyroY: Number(data.gyroY),
          gyroZ: Number(data.gyroZ),
          accelX: Number(data.accelX),
          accelY: Number(data.accelY),
          accelZ: Number(data.accelZ),
          latitude: location.lat,
          longitude: location.lng
        };
        
        setAllSensorData(prev => [...prev, sensorRecord]);
        
        setTemperatureData(prev => [...prev.slice(-30), { 
          time: timestamp, 
          value: Number(data.temperature) 
        }]);
        
        setPressureData(prev => [...prev.slice(-30), { 
          time: timestamp, 
          value: Number(data.pressure) 
        }]);
        
        setSoundData(prev => [...prev.slice(-30), { 
          time: timestamp, 
          value: Number(data.sound) 
        }]);
        
        setGyroData(prev => [...prev.slice(-30), {
          time: timestamp,
          x: Number(data.gyroX),
          y: Number(data.gyroY),
          z: Number(data.gyroZ)
        }]);
      } catch (err) {
        console.error("WS parse error", err);
      }
    };
    ws.onclose = () => {
      console.log("WS closed");
      setWsStatus("Disconnected");
    };
    ws.onerror = () => setWsStatus("Error");
    return () => ws.close();
  }, [location]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [currentStream]);

  const cardStyle = {
    background: "linear-gradient(145deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)",
    borderRadius: 20,
    padding: 28,
    border: "1px solid rgba(148, 163, 184, 0.2)",
    boxShadow: "0 25px 70px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08) inset",
    backdropFilter: "blur(20px)",
    position: "relative",
    overflow: "hidden"
  };

  const metricCardStyle = {
    background: "linear-gradient(145deg, rgba(51, 65, 85, 0.9) 0%, rgba(30, 41, 59, 0.9) 100%)",
    borderRadius: 16,
    padding: 24,
    border: "1px solid rgba(148, 163, 184, 0.3)",
    textAlign: "center",
    boxShadow: "0 12px 35px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.1)",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    cursor: "default",
    position: "relative",
    overflow: "hidden"
  };

  const buttonStyle = {
    background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
    border: "none",
    borderRadius: 12,
    padding: "14px 28px",
    color: "white",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 8px 24px rgba(59, 130, 246, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.2)",
    transition: "all 0.3s ease",
    display: "flex",
    alignItems: "center",
    gap: 8,
    textTransform: "uppercase",
    letterSpacing: "0.5px"
  };

  return (
    <div style={{ 
      background: "linear-gradient(135deg, #020617 0%, #0f172a 25%, #1e293b 50%, #0f172a 75%, #020617 100%)", 
      color: "#fff", 
      minHeight: "100vh", 
      padding: "40px",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif",
      backgroundAttachment: "fixed",
      position: "relative"
    }}>
      {/* Background grid pattern */}
      <div style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: "linear-gradient(rgba(59, 130, 246, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(59, 130, 246, 0.05) 1px, transparent 1px)",
        backgroundSize: "50px 50px",
        pointerEvents: "none",
        zIndex: 0
      }}></div>

      {/* Content wrapper */}
      <div style={{ position: "relative", zIndex: 1, maxWidth: "1920px", margin: "0 auto" }}>
        
        {/* Header with NASA-grade branding */}
        <div style={{ 
          display: "flex", 
          justifyContent: "space-between", 
          alignItems: "center", 
          marginBottom: 40,
          padding: "0 8px"
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
              <div style={{
                width: 60,
                height: 60,
                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                borderRadius: 16,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 32,
                boxShadow: "0 10px 30px rgba(59, 130, 246, 0.5)"
              }}>
                🌊
              </div>
              <div>
                <h1 style={{ 
                  fontSize: 42, 
                  fontWeight: 900, 
                  margin: 0,
                  background: "linear-gradient(120deg, #60a5fa 0%, #34d399 50%, #a78bfa 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  letterSpacing: "-1px",
                  lineHeight: 1.2
                }}>
                  AquaSense Pro
                </h1>
                <p style={{ 
                  margin: "4px 0 0 0", 
                  color: "#94a3b8",
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: "2px",
                  textTransform: "uppercase"
                }}>
                  Marine Intelligence & Detection System
                </p>
              </div>
            </div>
          </div>
          
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <button 
              onClick={exportToExcel}
              style={{
                ...buttonStyle,
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                boxShadow: "0 8px 24px rgba(16, 185, 129, 0.4)"
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 12px 32px rgba(16, 185, 129, 0.6)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 8px 24px rgba(16, 185, 129, 0.4)";
              }}
            >
              <span style={{ fontSize: 18 }}>📊</span> Export Excel
            </button>
            
            {/* Camera Selector */}
            {availableCameras.length > 1 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <label style={{ fontSize: 12, color: "#94a3b8", fontWeight: 600, letterSpacing: "1px" }}>
                  📹 CAMERA SOURCE
                </label>
                <select
                  value={selectedCameraId || ''}
                  onChange={(e) => switchCamera(e.target.value || null)}
                  style={{
                    background: "linear-gradient(135deg, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.95) 100%)",
                    border: "1px solid rgba(59, 130, 246, 0.4)",
                    borderRadius: 12,
                    padding: "12px 16px",
                    color: "#fff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    backdropFilter: "blur(10px)",
                    boxShadow: "0 8px 24px rgba(59, 130, 246, 0.3)",
                    minWidth: 200,
                    outline: "none"
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = "rgba(59, 130, 246, 0.7)";
                    e.currentTarget.style.boxShadow = "0 12px 32px rgba(59, 130, 246, 0.5)";
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = "rgba(59, 130, 246, 0.4)";
                    e.currentTarget.style.boxShadow = "0 8px 24px rgba(59, 130, 246, 0.3)";
                  }}
                >
                  {availableCameras.map((camera, index) => (
                    <option 
                      key={camera.deviceId} 
                      value={camera.deviceId}
                      style={{ 
                        background: "#1e293b", 
                        color: "#fff",
                        padding: "8px"
                      }}
                    >
                      📹 {camera.label || `Camera ${index + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            <div style={{
              ...metricCardStyle,
              padding: "14px 28px",
              background: wsStatus === "Connected" 
                ? "linear-gradient(135deg, #10b981 0%, #059669 100%)" 
                : "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
              boxShadow: wsStatus === "Connected"
                ? "0 0 30px rgba(16, 185, 129, 0.5)"
                : "0 0 30px rgba(239, 68, 68, 0.5)",
              border: wsStatus === "Connected"
                ? "2px solid rgba(16, 185, 129, 0.5)"
                : "2px solid rgba(239, 68, 68, 0.5)"
            }}>
              <span style={{ fontSize: 15, fontWeight: 800, letterSpacing: "1px" }}>
                <span className="pulse" style={{ fontSize: 18 }}>●</span> {wsStatus.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Stats Overview Bar */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 20,
          marginBottom: 32
        }}>
          <div style={{
            ...metricCardStyle,
            background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
            boxShadow: "0 10px 35px rgba(59, 130, 246, 0.5)"
          }}>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 8, fontWeight: 600 }}>LIVE FISH COUNT</div>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{fishCount}</div>
          </div>
          <div style={{
            ...metricCardStyle,
            background: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
            boxShadow: "0 10px 35px rgba(139, 92, 246, 0.5)"
          }}>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 8, fontWeight: 600 }}>TOTAL DETECTED</div>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{totalFishDetected}</div>
          </div>
          <div style={{
            ...metricCardStyle,
            background: "linear-gradient(135deg, #ec4899 0%, #db2777 100%)",
            boxShadow: "0 10px 35px rgba(236, 72, 153, 0.5)"
          }}>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 8, fontWeight: 600 }}>IMAGES CAPTURED</div>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{capturedImages.length}</div>
          </div>
          <div style={{
            ...metricCardStyle,
            background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
            boxShadow: "0 10px 35px rgba(245, 158, 11, 0.5)"
          }}>
            <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 8, fontWeight: 600 }}>DATA POINTS</div>
            <div style={{ fontSize: 40, fontWeight: 900 }}>{allSensorData.length}</div>
          </div>
        </div>

      {/* Top Row - Camera, Map, and Key Metrics */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "1.5fr 1fr", 
        gap: 24, 
        marginBottom: 24,
        alignItems: "start"
      }}>
        {/* Left Column - Camera and Map */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Camera Feed with Fish Detection */}
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 22, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 26 }}>🎥</span> AI Fish Detection Camera
              </h3>
              <div style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                padding: "10px 20px",
                borderRadius: 12,
                fontSize: 15,
                fontWeight: 800,
                boxShadow: "0 4px 12px rgba(59, 130, 246, 0.4)",
                border: "1px solid rgba(255, 255, 255, 0.1)"
              }}>
                🐟 Fish Detected: {fishCount}
              </div>
            </div>
            <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", aspectRatio: "16/9" }}>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                style={{ 
                  width: "100%", 
                  height: "100%",
                  display: "block",
                  background: "#000",
                  objectFit: "cover"
                }} 
              />
              <canvas
                ref={canvasRef}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none"
                }}
              />
              <div style={{
                position: "absolute",
                top: 16,
                left: 16,
                background: "rgba(0, 0, 0, 0.8)",
                padding: "10px 16px",
                borderRadius: 10,
                fontSize: 13,
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                fontWeight: 700
              }}>
                <span style={{ color: "#10b981", fontWeight: 800 }}>● LIVE</span> | AI Detection Active
                {availableCameras.length > 1 && (
                  <div style={{ marginTop: 4, fontSize: 11, color: "#60a5fa" }}>
                    📹 {availableCameras.find(cam => cam.deviceId === selectedCameraId)?.label || 'Default Camera'}
                  </div>
                )}
              </div>
              <div style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: fishCount > 0 ? "rgba(16, 185, 129, 0.9)" : "rgba(0, 0, 0, 0.8)",
                padding: "10px 16px",
                borderRadius: 10,
                fontSize: 12,
                backdropFilter: "blur(10px)",
                border: fishCount > 0 ? "2px solid #10b981" : "1px solid rgba(59, 130, 246, 0.3)",
                fontWeight: 700,
                maxWidth: "220px",
                animation: fishCount > 0 ? "pulse 2s infinite" : "none"
              }}>
                <div style={{ color: fishCount > 0 ? "#ffffff" : "#60a5fa", marginBottom: 4, fontSize: 13 }}>
                  {fishCount > 0 ? "� FISH DETECTED!" : "👀 Scanning..."}
                </div>
                <div style={{ color: fishCount > 0 ? "#f0fdf4" : "#94a3b8", fontSize: 11 }}>
                  {fishCount > 0 
                    ? `Found ${fishCount} fish - Auto-capturing...` 
                    : "Hold colorful objects in view (orange, red, blue, yellow)"
                  }
                </div>
              </div>
              <div style={{
                position: "absolute",
                bottom: 16,
                left: 16,
                right: 16,
                background: "rgba(0, 0, 0, 0.8)",
                padding: "12px 16px",
                borderRadius: 10,
                fontSize: 12,
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(148, 163, 184, 0.2)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span style={{ color: "#94a3b8" }}>
                  {model ? "✅ AI Model Ready" : "⏳ Loading AI Model..."} | COCO-SSD Detection
                </span>
                <button
                  onClick={captureImage}
                  style={{
                    background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                    border: "none",
                    borderRadius: 8,
                    padding: "6px 12px",
                    color: "white",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(16, 185, 129, 0.4)"
                  }}
                  onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.05)"}
                  onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
                >
                  📸 Capture Now
                </button>
              </div>
            </div>
          </div>

          {/* Map */}
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0, fontSize: 22, fontWeight: 800, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 26 }}>🗺️</span> GPS Location Tracker
            </h3>
            <div style={{ height: 350, borderRadius: 16, overflow: "hidden", border: "2px solid rgba(59, 130, 246, 0.3)" }}>
              <MapContainer 
                center={[location.lat, location.lng]} 
                zoom={13} 
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom={false}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Marker position={[location.lat, location.lng]}>
                  <Popup>
                    <div style={{ color: "#000", fontWeight: 600 }}>
                      📍 Current Position<br/>
                      Lat: {location.lat}°N<br/>
                      Lng: {location.lng}°E
                    </div>
                  </Popup>
                </Marker>
                <Circle 
                  center={[location.lat, location.lng]} 
                  radius={500} 
                  pathOptions={{ 
                    color: '#ef4444', 
                    fillColor: '#ef4444',
                    fillOpacity: 0.2 
                  }} 
                />
              </MapContainer>
            </div>
            <div style={{ 
              marginTop: 16,
              background: "linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(16, 185, 129, 0.15))", 
              padding: 16, 
              borderRadius: 12,
              border: "1px solid rgba(59, 130, 246, 0.4)",
              fontSize: 16,
              fontWeight: 700,
              textAlign: "center",
              letterSpacing: "0.5px"
            }}>
              📍 {location.lat}°N, {location.lng}°E
            </div>
          </div>
        </div>

        {/* Right Column - Metrics */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Gyroscope */}
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 24 }}>🎯</span> Gyroscope (3-Axis)
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ 
                ...metricCardStyle, 
                background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                boxShadow: "0 8px 24px rgba(59, 130, 246, 0.4)"
              }}>
                <div style={{ fontSize: 13, opacity: 0.95, marginBottom: 4 }}>X-Axis</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{gyro.x}</div>
              </div>
              <div style={{ 
                ...metricCardStyle, 
                background: "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)",
                boxShadow: "0 8px 24px rgba(139, 92, 246, 0.4)"
              }}>
                <div style={{ fontSize: 13, opacity: 0.95, marginBottom: 4 }}>Y-Axis</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{gyro.y}</div>
              </div>
              <div style={{ 
                ...metricCardStyle, 
                background: "linear-gradient(135deg, #ec4899 0%, #db2777 100%)",
                boxShadow: "0 8px 24px rgba(236, 72, 153, 0.4)"
              }}>
                <div style={{ fontSize: 13, opacity: 0.95, marginBottom: 4 }}>Z-Axis</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{gyro.z}</div>
              </div>
            </div>
          </div>

          {/* Environmental Metrics */}
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 24 }}>🌡️</span> Environment
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ 
                ...metricCardStyle, 
                background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                boxShadow: "0 8px 24px rgba(245, 158, 11, 0.4)"
              }}>
                <div style={{ fontSize: 13, opacity: 0.95, marginBottom: 4 }}>🌡️ Temperature</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{currentTemp.toFixed(1)}°C</div>
              </div>
              <div style={{ 
                ...metricCardStyle, 
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                boxShadow: "0 8px 24px rgba(16, 185, 129, 0.4)"
              }}>
                <div style={{ fontSize: 13, opacity: 0.95, marginBottom: 4 }}>🌊 Pressure</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{currentPressure.toFixed(0)} Pa</div>
              </div>
              <div style={{ 
                ...metricCardStyle, 
                background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
                boxShadow: "0 8px 24px rgba(239, 68, 68, 0.4)"
              }}>
                <div style={{ fontSize: 13, opacity: 0.95, marginBottom: 4 }}>� Sound Level</div>
                <div style={{ fontSize: 32, fontWeight: 800 }}>{currentSound.toFixed(0)} dB</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Data Graphs - Smooth Curves */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "1fr 1fr", 
        gap: 24, 
        marginBottom: 24 
      }}>
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24 }}>🌡️</span> Temperature Trends
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={temperatureData}>
              <defs>
                <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
              <XAxis 
                dataKey="time" 
                stroke="#94a3b8" 
                fontSize={12}
                tickFormatter={(value) => value.split(':').slice(1).join(':')}
              />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  background: "rgba(30, 41, 59, 0.95)", 
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                  borderRadius: 12,
                  backdropFilter: "blur(10px)"
                }} 
              />
              <Area 
                type="natural" 
                dataKey="value" 
                stroke="#f59e0b" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorTemp)"
                dot={false}
                animationDuration={300}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24 }}>🌊</span> Pressure Variations
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={pressureData}>
              <defs>
                <linearGradient id="colorPressure" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
              <XAxis 
                dataKey="time" 
                stroke="#94a3b8" 
                fontSize={12}
                tickFormatter={(value) => value.split(':').slice(1).join(':')}
              />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  background: "rgba(30, 41, 59, 0.95)", 
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                  borderRadius: 12,
                  backdropFilter: "blur(10px)"
                }} 
              />
              <Area 
                type="natural" 
                dataKey="value" 
                stroke="#10b981" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorPressure)"
                dot={false}
                animationDuration={300}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Second Row of Graphs */}
      <div style={{ 
        display: "grid", 
        gridTemplateColumns: "1fr 1fr", 
        gap: 24,
        marginBottom: 24 
      }}>
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24 }}>🔊</span> Sound Level Analysis
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={soundData}>
              <defs>
                <linearGradient id="colorSound" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
              <XAxis 
                dataKey="time" 
                stroke="#94a3b8" 
                fontSize={12}
                tickFormatter={(value) => value.split(':').slice(1).join(':')}
              />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  background: "rgba(30, 41, 59, 0.95)", 
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                  borderRadius: 12,
                  backdropFilter: "blur(10px)"
                }} 
              />
              <Area 
                type="natural" 
                dataKey="value" 
                stroke="#ef4444" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorSound)"
                dot={false}
                animationDuration={300}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24 }}>🎯</span> Gyroscope 3D Motion
          </h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={gyroData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.15)" />
              <XAxis 
                dataKey="time" 
                stroke="#94a3b8" 
                fontSize={12}
                tickFormatter={(value) => value.split(':').slice(1).join(':')}
              />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  background: "rgba(30, 41, 59, 0.95)", 
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                  borderRadius: 12,
                  backdropFilter: "blur(10px)"
                }} 
              />
              <Legend 
                wrapperStyle={{ fontSize: 12, fontWeight: 600 }}
              />
              <Line 
                type="natural" 
                dataKey="x" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={false}
                name="X-Axis"
                animationDuration={300}
              />
              <Line 
                type="natural" 
                dataKey="y" 
                stroke="#8b5cf6" 
                strokeWidth={3}
                dot={false}
                name="Y-Axis"
                animationDuration={300}
              />
              <Line 
                type="natural" 
                dataKey="z" 
                stroke="#ec4899" 
                strokeWidth={3}
                dot={false}
                name="Z-Axis"
                animationDuration={300}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Captured Fish Images Gallery */}
      {capturedImages.length > 0 && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, fontSize: 20, fontWeight: 700, marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 24 }}>📸</span> Fish Detection Gallery
          </h3>
          <div style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", 
            gap: 16 
          }}>
            {capturedImages.slice().reverse().map((img) => (
              <div 
                key={img.id} 
                style={{
                  ...cardStyle,
                  padding: 12,
                  background: "linear-gradient(145deg, rgba(51, 65, 85, 0.8) 0%, rgba(30, 41, 59, 0.8) 100%)",
                  cursor: "pointer"
                }}
                onClick={() => downloadImage(img.imageData, img.timestamp)}
              >
                <img 
                  src={img.imageData} 
                  alt={`Fish detected at ${img.timestamp}`}
                  style={{ 
                    width: "100%", 
                    borderRadius: 12,
                    marginBottom: 8,
                    border: "2px solid rgba(16, 185, 129, 0.5)"
                  }} 
                />
                <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>
                  {img.timestamp}
                </div>
                <div style={{ 
                  fontSize: 13, 
                  fontWeight: 700,
                  color: "#10b981"
                }}>
                  🐟 {img.fishCount} Fish Detected
                </div>
                <div style={{ 
                  fontSize: 10, 
                  color: "#64748b", 
                  marginTop: 4,
                  fontStyle: "italic"
                }}>
                  Click to download
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hidden canvas for image capture */}
      <canvas ref={captureCanvasRef} style={{ display: "none" }} />

      </div>
    </div>
  );
}
