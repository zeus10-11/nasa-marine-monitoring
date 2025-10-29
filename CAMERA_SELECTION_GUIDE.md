# 📹 Camera Selection Guide

## ✅ New Feature: Manual Camera Selection

Your NASA Marine Monitoring Dashboard now includes a **camera selection dropdown** that allows you to manually choose which camera to use!

## 🎯 How to Use Camera Selection

### 1. **Locate the Camera Selector**
- Look in the **top-right corner** of the dashboard
- You'll see a dropdown labeled **"📹 CAMERA SOURCE"**
- This appears **only if you have multiple cameras** connected

### 2. **Switch Between Cameras**
- **Click the dropdown** to see all available cameras
- **Select any camera** from the list
- The camera feed will **switch immediately**
- No page refresh needed!

### 3. **Camera Identification**
The dropdown shows:
- 📹 **Integrated Camera** (built-in webcam)
- 📹 **USB Camera 2.0** (external USB camera)
- 📹 **Camera 3** (if you have more cameras)

## 🎨 What You'll See

### In the Header:
```
[📊 Export Excel] [📹 CAMERA SOURCE ▼] [● CONNECTED]
```

### Camera Options:
```
📹 CAMERA SOURCE
├── 📹 Integrated Camera
├── 📹 USB Camera 2.0  ← Select this for USB camera
└── 📹 Logitech HD Webcam
```

### In the Camera Feed:
```
● LIVE | AI Detection Active
📹 USB Camera 2.0  ← Shows current camera
```

## 🚀 Features

✅ **Real-time Switching** - No page refresh needed
✅ **Smart Detection** - Still prioritizes USB cameras on startup
✅ **Visual Feedback** - Shows current camera name in feed
✅ **Professional Styling** - Matches NASA theme
✅ **Auto-cleanup** - Properly stops previous camera streams
✅ **Error Handling** - Falls back gracefully if camera switch fails

## 🔧 Technical Details

### Camera Priority (on startup):
1. **Smart USB Detection** - Cameras with USB keywords
2. **Device 1 Fallback** - Second camera
3. **Default Camera** - First available camera

### Supported Cameras:
✅ Built-in laptop cameras
✅ USB webcams (Logitech, Microsoft, etc.)
✅ External cameras
✅ Multiple camera setups
✅ Virtual cameras (OBS, etc.)

## 💡 Usage Tips

### For Development:
- **Test both cameras** to see which gives better image quality
- **USB cameras often have better quality** than built-in cameras
- **Switch cameras during live demo** without interruption

### For NASA Presentation:
- **Pre-select the best camera** before starting
- **Show the camera switching feature** as a professional capability
- **Mention multi-camera support** for different monitoring angles

### Troubleshooting:
- **No dropdown visible?** - You may only have one camera
- **Camera not switching?** - Check browser console (F12) for errors
- **Poor quality?** - Try different cameras in the dropdown

## 🎬 Demo Script for NASA

**What to say:**
> "Our system supports multiple camera inputs with real-time switching capability. This allows marine researchers to use the best available camera equipment, switch between different monitoring angles, and maintain professional video quality for accurate fish detection."

**Demo actions:**
1. Point out the camera selector dropdown
2. Switch between cameras while fish detection is running
3. Show how the camera name updates in the feed
4. Mention that detection continues seamlessly

## 📊 Current Status

✅ **Smart USB prioritization** on startup
✅ **Manual camera selection** dropdown
✅ **Real-time camera switching**
✅ **Visual camera indicators**
✅ **Professional NASA-grade styling**
✅ **Error handling and cleanup**

---

## 🎯 Quick Test

1. **Refresh browser** at http://localhost:3000
2. **Look for camera dropdown** in top-right corner
3. **Click dropdown** to see available cameras
4. **Select different camera** to test switching
5. **Watch camera feed update** instantly

**The camera selection feature is now ready for your NASA presentation!** 📹🚀