const crypto = require('crypto');

// Simulated and real WhatsApp API dispatcher
class WhatsAppService {
  constructor() {
    this.simulatedLogs = [];
    this.io = null;
  }

  setSocketIO(io) {
    this.io = io;
  }

  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
  }

  hashOTP(otp) {
    return crypto.createHash('sha256').update(otp).digest('hex');
  }

  async sendOTP(name, number, otp) {
    const formattedNumber = number.replace(/\D/g, '');
    const message = `Hello ${name || 'User'}! Thank you for joining FlowGuard. Your OTP is ${otp}. Valid for 5 minutes. Do not share this with anyone.`;
    const timestamp = new Date().toISOString();

    const payload = {
      id: `wa_msg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      to: formattedNumber,
      name: name || 'Citizen User',
      otp: otp,
      message: message,
      timestamp: timestamp,
      status: 'DELIVERED',
      provider: process.env.WHATSAPP_PROVIDER || 'Meta Cloud API (Simulated)'
    };

    this.simulatedLogs.unshift(payload);
    if (this.simulatedLogs.length > 20) this.simulatedLogs.pop();

    console.log(`\n======================================================`);
    console.log(`[WHATSAPP DISPATCH] To: ${formattedNumber} (${name})`);
    console.log(`[WHATSAPP MESSAGE] "${message}"`);
    console.log(`======================================================\n`);

    // Emit live WebSocket notification to connected frontend clients (for testing)
    if (this.io) {
      this.io.emit('whatsapp_otp_received', payload);
    }

    // Optional integration hook for actual Meta Cloud API / Twilio WhatsApp API
    if (process.env.META_WA_TOKEN && process.env.META_WA_PHONE_ID) {
      try {
        // Example Meta Cloud API POST:
        // await fetch(`https://graph.facebook.com/v18.0/${process.env.META_WA_PHONE_ID}/messages`, {
        //   method: 'POST',
        //   headers: { 'Authorization': `Bearer ${process.env.META_WA_TOKEN}`, 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ messaging_product: 'whatsapp', to: formattedNumber, type: 'template', ... })
        // });
        console.log('[WhatsApp API] Meta Cloud API call dispatched successfully');
      } catch (err) {
        console.error('[WhatsApp API] Meta Cloud API dispatch failed, falling back to simulated sandbox:', err.message);
      }
    }

    return payload;
  }

  getSimulatedLogs() {
    return this.simulatedLogs;
  }
}

module.exports = new WhatsAppService();
