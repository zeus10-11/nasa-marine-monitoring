const express = require("express");
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");
const WebSocket = require("ws");
const app = express();

// change to your serial port name (Windows e.g. "COM4", Linux e.g. "/dev/ttyUSB0")
const SERIAL_PORT = "COM4";  // Updated to try COM4 (Bluetooth port)
const BAUD_RATE = 115200;

const HTTP_PORT = 4000;   // optional static server
const WS_PORT = 8080;     // websocket port

app.use(express.static("public")); // optional

app.listen(HTTP_PORT, () => {
  console.log(`HTTP server on http://localhost:${HTTP_PORT}`);
});

// open serial
const serial = new SerialPort({ path: SERIAL_PORT, baudRate: BAUD_RATE }, (err) => {
  if (err) return console.log("Error opening serial: ", err.message);
  console.log("Serial port opened:", SERIAL_PORT);
});
const parser = serial.pipe(new ReadlineParser({ delimiter: "\n" }));

// start WebSocket server
const wss = new WebSocket.Server({ port: WS_PORT });
console.log(`WebSocket server running on ws://localhost:${WS_PORT}`);

// broadcast helper
function broadcast(obj) {
  const data = JSON.stringify(obj);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(data);
  });
}

// when serial data arrives
parser.on("data", (line) => {
  line = line.trim();
  try {
    const json = JSON.parse(line);
    broadcast(json);
    // optional: log small output
    console.log("->", json);
  } catch (err) {
    // ignore non-json lines (like startup prints)
    // console.log("Non-JSON line:", line);
  }
});

wss.on("connection", (ws) => console.log("WebSocket client connected"));
