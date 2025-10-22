# ✅ Camera Changed to Device 1 (External Camera)

## What Changed:
The camera now **automatically selects Camera Device 1** (typically your external/USB camera) as the default.

## How It Works:
1. **Detects all available cameras** on your system
2. **Lists them in console** so you can see which is which
3. **Uses Device 1** (second camera) if available
4. **Falls back to default** if only one camera exists

## To Test:

1. **Refresh your browser** at http://localhost:3000
2. **Open browser console** (F12)
3. **Look for this message:**
   ```
   📹 Available cameras: 
   0: Integrated Camera
   1: USB Camera (or your external camera name)
   ✅ Camera initialized: Device 1
   ```

## Camera Device Order:
- **Device 0** = Built-in laptop camera (usually front-facing)
- **Device 1** = External USB camera or second camera
- **Device 2+** = Additional cameras if connected

## If You Want to Change Camera:

To use a different camera, change this line in `src/App.jsx`:
```javascript
// Currently using device 1:
const deviceId = videoDevices.length > 1 ? videoDevices[1].deviceId : undefined;

// To use device 0 (default):
const deviceId = videoDevices.length > 0 ? videoDevices[0].deviceId : undefined;

// To use device 2:
const deviceId = videoDevices.length > 2 ? videoDevices[2].deviceId : undefined;
```

## Troubleshooting:

### Camera Not Switching?
1. **Refresh page** (Ctrl+F5)
2. **Check console** - see which cameras are detected
3. **Grant camera permissions** when prompted
4. **Try different browser** (Chrome works best)

### No Camera Showing?
1. Ensure camera is plugged in (for USB cameras)
2. Close other apps using the camera (Zoom, Teams, etc.)
3. Check browser camera permissions
4. Refresh the page

### Want to See All Cameras?
Open browser console (F12) and you'll see:
```
📹 Available cameras: 0: Camera Name 1, 1: Camera Name 2, 2: Camera Name 3
```

---

## Current Status:
✅ **Server Running**: http://localhost:3000
✅ **Camera**: Set to Device 1 (external/USB camera)
✅ **AI Fish Detection**: COCO-SSD Model loaded
✅ **Auto-Capture**: Enabled

**Refresh your browser to use the new camera!** 📹
