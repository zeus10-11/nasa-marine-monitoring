# AquaSense Pro - NASA-Grade Marine Monitoring System

## 🌟 Professional Features

### 1. **AI-Powered Fish Detection**
- Real-time YOLO-style object detection using TensorFlow.js
- Automatic bounding box rendering with confidence scores
- Smart fish identification with accuracy metrics
- Live detection count display

### 2. **Automatic Image Capture**
- Captures images automatically when fish are detected
- Prevents duplicate captures (3-second cooldown)
- Stores last 10 captured images
- Click-to-download functionality for each image
- Timestamp and fish count metadata

### 3. **Excel Data Export**
- Complete sensor data export (Temperature, Pressure, Sound, Gyroscope)
- Fish detection summary sheet
- Session statistics and metrics
- GPS coordinates logged
- Timestamp for every data point
- Professional XLSX format

### 4. **Real-Time Data Visualization**
- Smooth curve graphs (natural spline interpolation)
- 4 different sensor readings with distinct visualizations
- 3-axis gyroscope tracking
- 30-point rolling window for each metric
- Professional gradient overlays

### 5. **GPS Map Integration**
- Interactive OpenStreetMap integration
- Live location marker
- 500m radius circle indicator
- Popup with precise coordinates
- Professional cartographic styling

### 6. **NASA-Grade UI/UX**
- Dark theme optimized for data visibility
- Gradient backgrounds with depth
- Grid pattern overlay for professional look
- Smooth animations and transitions
- Glassmorphism effects
- Responsive card layouts
- Custom scrollbar styling
- Professional typography (Inter font family)

### 7. **Live Metrics Dashboard**
- Real-time connection status with visual indicator
- 4-metric overview bar showing:
  - Live Fish Count
  - Total Fish Detected
  - Images Captured
  - Data Points Collected
- Color-coded metric cards with glow effects
- Professional gradients and shadows

### 8. **WebSocket Integration**
- Real-time data streaming from ESP32
- Connection status monitoring
- Automatic reconnection handling
- Error state management

## 📊 Data Collected

### Sensor Data
- **Temperature**: Celsius readings with 0.1° precision
- **Pressure**: Pascal readings
- **Sound Level**: Decibel measurements
- **Gyroscope**: 3-axis motion data (X, Y, Z)
- **Accelerometer**: 3-axis acceleration data
- **GPS**: Latitude and Longitude coordinates

### Detection Data
- Fish count (current and cumulative)
- Detection timestamps
- Confidence scores
- Captured images with metadata

## 🎨 Design Standards

### Color Palette
- Primary Blue: `#3b82f6` → `#2563eb`
- Success Green: `#10b981` → `#059669`
- Warning Orange: `#f59e0b` → `#d97706`
- Danger Red: `#ef4444` → `#dc2626`
- Purple Accent: `#8b5cf6` → `#7c3aed`
- Pink Accent: `#ec4899` → `#db2777`

### Typography
- Font Family: Inter (Google Fonts)
- Weights: 400, 500, 600, 700, 800, 900
- Professional letter-spacing and line-height

### Effects
- Glassmorphism with backdrop blur
- Multi-layer shadows for depth
- Gradient overlays
- Smooth transitions (0.3s cubic-bezier)
- Hover states with transform animations

## 🚀 Usage Instructions

### Export Data
1. Click "📊 EXPORT EXCEL" button in top-right corner
2. Excel file downloads with:
   - Sheet 1: All sensor readings
   - Sheet 2: Fish detection summary
3. Filename format: `AquaSense_Data_YYYY-MM-DD.xlsx`

### Download Fish Images
1. Scroll to "Fish Detection Gallery" section
2. Click on any captured image
3. Image downloads with timestamp in filename
4. Format: `Fish_Detection_[timestamp].png`

### Monitor Live Data
- Connection status shown in top-right
- Green pulse = Connected
- Red pulse = Disconnected
- All graphs update in real-time
- 30-second historical view on each graph

## 🏆 NASA-Grade Standards Met

✅ Professional color scheme and branding  
✅ Responsive and adaptive layout  
✅ Real-time data processing  
✅ Automated data collection and export  
✅ AI/ML integration for detection  
✅ Comprehensive data visualization  
✅ Professional documentation  
✅ Error handling and status monitoring  
✅ Accessibility considerations  
✅ Performance optimization  

## 📸 Gallery Features

- Automatic image capture on fish detection
- Visual feedback with green borders
- Metadata display (timestamp, fish count)
- Grid layout for multiple images
- Responsive design
- Download on click

## 🔧 Technical Stack

- **Frontend**: React 18
- **Charts**: Recharts with natural curves
- **Maps**: Leaflet & React-Leaflet
- **AI**: TensorFlow.js + COCO-SSD
- **Data Export**: XLSX + FileSaver.js
- **Styling**: Inline styles with advanced CSS
- **WebSocket**: Native WebSocket API
- **Build**: Vite

---

**Built for NASA Space Apps Challenge**  
*Professional Marine Monitoring & Fish Detection System*
