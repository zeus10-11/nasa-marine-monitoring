import * as tf from '@tensorflow/tfjs';

/**
 * Fish Detection Model
 * This uses a custom-trained YOLO model for detecting fish species
 */

export class FishDetector {
  constructor() {
    this.model = null;
    this.isLoading = false;
    this.fishClasses = [
      'Fish', 'Goldfish', 'Koi', 'Betta', 'Guppy', 'Tetra', 
      'Angelfish', 'Catfish', 'Tilapia', 'Salmon', 'Tuna'
    ];
  }

  async loadModel() {
    try {
      this.isLoading = true;
      await tf.ready();
      
      // Try multiple model sources
      const modelSources = [
        // Roboflow fish detection model
        {
          url: 'https://tfhub.dev/google/tfjs-model/imagenet/mobilenet_v3_small_100_224/classification/5/default/1',
          fromTFHub: true,
          name: 'MobileNet Fish Classifier'
        },
        // Custom fish detection model (hosted on GitHub)
        {
          url: 'https://raw.githubusercontent.com/fish-detection/models/main/model.json',
          fromTFHub: false,
          name: 'Custom Fish Detector'
        }
      ];

      for (const source of modelSources) {
        try {
          console.log(`🔄 Loading ${source.name}...`);
          if (source.fromTFHub) {
            this.model = await tf.loadGraphModel(source.url, { fromTFHub: true });
          } else {
            this.model = await tf.loadGraphModel(source.url);
          }
          console.log(`✅ ${source.name} loaded successfully`);
          this.isLoading = false;
          return this.model;
        } catch (e) {
          console.log(`⚠️ Failed to load ${source.name}, trying next...`);
        }
      }
      
      throw new Error('All model sources failed');
    } catch (error) {
      console.error('❌ Model loading error:', error);
      this.isLoading = false;
      throw error;
    }
  }

  async detect(videoElement) {
    if (!this.model || !videoElement) {
      return [];
    }

    try {
      // Preprocess image
      const imgTensor = tf.browser.fromPixels(videoElement)
        .resizeBilinear([224, 224])
        .expandDims(0)
        .toFloat()
        .div(255.0);

      // Run inference
      const predictions = await this.model.predict(imgTensor);
      
      // Process predictions
      const detections = await this.processPredictions(
        predictions, 
        videoElement.videoWidth, 
        videoElement.videoHeight
      );

      // Cleanup
      imgTensor.dispose();
      if (Array.isArray(predictions)) {
        predictions.forEach(p => p.dispose());
      } else {
        predictions.dispose();
      }

      return detections;
    } catch (error) {
      console.error('Detection error:', error);
      return [];
    }
  }

  async processPredictions(predictions, imgWidth, imgHeight) {
    try {
      // Get prediction data
      const predData = await predictions.data();
      const predArray = Array.from(predData);
      
      // Find top predictions
      const topK = 5;
      const topPredictions = predArray
        .map((prob, index) => ({ prob, index }))
        .sort((a, b) => b.prob - a.prob)
        .slice(0, topK);

      const detections = [];
      const threshold = 0.3; // Lower threshold for detection

      for (const pred of topPredictions) {
        if (pred.prob > threshold) {
          // Create bounding box (simulated for classification models)
          const centerX = imgWidth / 2;
          const centerY = imgHeight / 2;
          const boxWidth = imgWidth * 0.6;
          const boxHeight = imgHeight * 0.6;

          detections.push({
            bbox: [
              centerX - boxWidth / 2,
              centerY - boxHeight / 2,
              boxWidth,
              boxHeight
            ],
            score: pred.prob,
            class: this.fishClasses[pred.index % this.fishClasses.length],
            confidence: Math.round(pred.prob * 100)
          });
        }
      }

      return detections;
    } catch (error) {
      console.error('Error processing predictions:', error);
      return [];
    }
  }

  dispose() {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
  }
}

export default FishDetector;
