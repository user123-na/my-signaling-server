const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

// কে কোন আইডিতে কানেক্ট আছে তা ট্র্যাক করার ম্যাপিং
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // ইউজার তার ইউনিক আইডি রেজিস্টার করবে
  socket.on('register', (peerId) => {
    onlineUsers.set(peerId, socket.id);
    console.log(`Registered Peer ID: ${peerId} with Socket ID: ${socket.id}`);
  });

  // WebRTC Offer পাঠানো
  socket.on('offer', ({ targetId, offer, senderId }) => {
    const targetSocketId = onlineUsers.get(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('offer', { offer, senderId });
    }
  });

  // WebRTC Answer পাঠানো
  socket.on('answer', ({ targetId, answer }) => {
    const targetSocketId = onlineUsers.get(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('answer', { answer });
    }
  });

  // ICE Candidates পাঠানো
  socket.on('ice-candidate', ({ targetId, candidate }) => {
    const targetSocketId = onlineUsers.get(targetId);
    if (targetSocketId) {
      io.to(targetSocketId).emit('ice-candidate', { candidate });
    }
  });

  socket.on('disconnect', () => {
    for (let [peerId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(peerId);
        console.log(`User disconnected: ${peerId}`);
        break;
      }
    }
  });
});

server.listen(5000, () => {
  console.log('Signalling server running on port 5000');
});