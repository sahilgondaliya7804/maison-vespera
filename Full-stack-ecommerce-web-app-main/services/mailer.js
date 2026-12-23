const tls = require('tls');
const net = require('net');
const fs = require('fs');
const path = require('path');

function buildOrderEmailHtml(order, user) {
  const recipientName = order?.shippingAddress?.name || user?.name || 'Valued Patron';
  const recipientEmail = order?.shippingAddress?.email || user?.email || 'client@vespera.luxury';
  const orderRef = order?.orderNumber || order?._id;
  const amountUsd = Number(order?.paymentIntent?.amount || 0) / 100;
  const displayCurrency = order?.paymentIntent?.displayCurrency || 'INR';
  const displayTotal =
    displayCurrency === 'INR'
      ? `₹${Math.round(amountUsd * 84).toLocaleString('en-IN')}`
      : `$${amountUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const method =
    order?.paymentIntent?.payment_method_types?.[0] === 'upi'
      ? `UPI (${order?.paymentIntent?.upiId || 'Verified UPI'})`
      : order?.paymentIntent?.payment_method_types?.[0] === 'cash'
      ? 'White-Glove Cash on Delivery'
      : order?.paymentIntent?.brand || 'Private Vault Card';

  const itemsHtml = (order?.products || [])
    .map((item) => {
      const title = item?.product?.title || item.title || 'Maison Vespera Edition';
      const priceUsd = Number(item?.product?.price || item.price || 0);
      const qty = Number(item.count || 1);
      const lineTotal =
        displayCurrency === 'INR'
          ? `₹${Math.round(priceUsd * qty * 84).toLocaleString('en-IN')}`
          : `$${(priceUsd * qty).toLocaleString('en-US')}`;
      return `
        <tr>
          <td style="padding:12px 8px;border-bottom:1px solid #2b223b;color:#f6f2ea;">
            <strong>${title}</strong><br/>
            <span style="font-size:12px;color:#a79ab7;">Finish: ${item.color || 'Black'}${item.size ? ` · Size: ${item.size}` : ''}</span>
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #2b223b;color:#cfc5dc;text-align:center;">${qty}</td>
          <td style="padding:12px 8px;border-bottom:1px solid #2b223b;color:#efe1c6;text-align:right;font-weight:600;">${lineTotal}</td>
        </tr>
      `;
    })
    .join('');

  const addr = order?.shippingAddress || {};
  const addressLine = [addr.address1, addr.address2, addr.city, addr.state, addr.zipcode, addr.country || 'India']
    .filter(Boolean)
    .join(', ');

  return `
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;background:#0b0910;color:#f6f2ea;padding:32px 20px;">
      <div style="max-width:640px;margin:0 auto;background:#140f1d;border:1px solid rgba(217,188,140,0.3);border-radius:14px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#1d142c 0%,#0f0b17 100%);padding:28px 32px;border-bottom:1px solid rgba(217,188,140,0.2);text-align:center;">
          <div style="font-size:11px;letter-spacing:4px;color:#d9bc8c;text-transform:uppercase;">Maison Vespera · Ahmedabad Flagship</div>
          <h1 style="margin:8px 0 4px;font-size:28px;color:#f6f2ea;font-weight:500;">Acquisition Confirmed</h1>
          <div style="font-size:13px;color:#a79ab7;">Order Reference: <strong style="color:#efe1c6;">${orderRef}</strong></div>
        </div>

        <div style="padding:28px 32px;">
          <p style="font-size:15px;color:#cfc5dc;line-height:1.6;">
            Dear <strong>${recipientName}</strong>,<br/>
            Thank you for your patronage at Maison Vespera. Your acquisition is now confirmed and entering white-glove inspection at our Ahmedabad Flagship Atelier.
          </p>

          <table style="width:100%;border-collapse:collapse;margin:20px 0;">
            <thead>
              <tr>
                <th style="text-align:left;padding:10px 8px;border-bottom:1px solid #d9bc8c;font-size:11px;color:#d9bc8c;text-transform:uppercase;letter-spacing:1.5px;">Edition</th>
                <th style="text-align:center;padding:10px 8px;border-bottom:1px solid #d9bc8c;font-size:11px;color:#d9bc8c;text-transform:uppercase;letter-spacing:1.5px;">Qty</th>
                <th style="text-align:right;padding:10px 8px;border-bottom:1px solid #d9bc8c;font-size:11px;color:#d9bc8c;text-transform:uppercase;letter-spacing:1.5px;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>

          <div style="background:rgba(217,188,140,0.08);border:1px solid rgba(217,188,140,0.22);border-radius:10px;padding:16px 20px;margin:20px 0;">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;color:#a79ab7;">
              <span>Payment Method:</span>
              <strong style="color:#f6f2ea;">${method}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;color:#a79ab7;">
              <span>Status:</span>
              <strong style="color:#44c496;">${order?.orderStatus || 'Confirmed'}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:16px;color:#efe1c6;margin-top:10px;padding-top:10px;border-top:1px solid rgba(217,188,140,0.18);">
              <span>Total Settled:</span>
              <strong>${displayTotal}</strong>
            </div>
          </div>

          <div style="font-size:13px;color:#a79ab7;line-height:1.7;">
            <strong style="color:#d9bc8c;">Delivery Destination:</strong><br/>
            ${recipientName} · ${addr.number || '+91 98252 65692'}<br/>
            ${addressLine || 'Ahmedabad, Gujarat, India'}<br/>
            ${order?.giftWrap ? '<br/><em>Complimentary Velvet Coffret & Wax Seal Presentation Included</em>' : ''}
            ${order?.giftMessage ? `<br/><em>Calligraphy Note: "${order.giftMessage}"</em>` : ''}
          </div>
        </div>

        <div style="background:#0d0a13;padding:20px 32px;border-top:1px solid rgba(217,188,140,0.16);text-align:center;font-size:12px;color:#a79ab7;">
          Maison Vespera · Sindhu Bhavan Marg, Bodakdev, Ahmedabad, India<br/>
          Concierge: +91 98252 65692 · concierge@vespera.luxury<br/>
          <span style="color:#d9bc8c;">Developed by Sahil Gondaliya</span>
        </div>
      </div>
    </div>
  `;
}

async function sendRawSmtp({ host, port, user, pass, from, to, subject, html }) {
  return new Promise((resolve, reject) => {
    const useTls = Number(port) === 465;
    const socket = useTls
      ? tls.connect({ host, port: Number(port) || 465, servername: host })
      : net.connect({ host, port: Number(port) || 587 });

    let step = 0;
    const b64User = Buffer.from(user).toString('base64');
    const b64Pass = Buffer.from(pass).toString('base64');

    const msg = [
      `From: "Maison Vespera" <${from}>`,
      `To: <${to}>`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=utf-8',
      '',
      html,
      '.',
    ].join('\r\n');

    socket.setTimeout(8000);
    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('SMTP timeout'));
    });
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      const resp = chunk.toString();
      if (resp.startsWith('4') || resp.startsWith('5')) {
        socket.destroy();
        return reject(new Error(`SMTP Error: ${resp.trim()}`));
      }
      if (step === 0 && resp.includes('220')) {
        step = 1;
        socket.write(`EHLO localhost\r\n`);
      } else if (step === 1 && resp.includes('250')) {
        step = 2;
        socket.write(`AUTH LOGIN\r\n`);
      } else if (step === 2 && resp.includes('334')) {
        step = 3;
        socket.write(`${b64User}\r\n`);
      } else if (step === 3 && resp.includes('334')) {
        step = 4;
        socket.write(`${b64Pass}\r\n`);
      } else if (step === 4 && resp.includes('235')) {
        step = 5;
        socket.write(`MAIL FROM:<${from}>\r\n`);
      } else if (step === 5 && resp.includes('250')) {
        step = 6;
        socket.write(`RCPT TO:<${to}>\r\n`);
      } else if (step === 6 && resp.includes('250')) {
        step = 7;
        socket.write(`DATA\r\n`);
      } else if (step === 7 && resp.includes('354')) {
        step = 8;
        socket.write(`${msg}\r\n`);
      } else if (step === 8 && resp.includes('250')) {
        step = 9;
        socket.write(`QUIT\r\n`);
        socket.end();
        resolve({ delivered: true, transport: 'smtp' });
      }
    });
  });
}

async function sendOrderConfirmationEmail(order, user) {
  const to = order?.shippingAddress?.email || user?.email;
  const orderRef = order?.orderNumber || order?._id;
  const subject = `Maison Vespera — Order Confirmation (${orderRef})`;
  const html = buildOrderEmailHtml(order, user);

  let transport = 'vespera-archive-outbox';
  let deliveredLive = false;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && to) {
    try {
      await sendRawSmtp({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT || 465,
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject,
        html,
      });
      transport = 'smtp-live';
      deliveredLive = true;
    } catch (err) {
      console.warn('Live SMTP failed, saved to Vespera Email Archive:', err.message);
    }
  }

  const outboxDir = path.join(__dirname, '..', 'data', 'emails');
  if (!fs.existsSync(outboxDir)) {
    fs.mkdirSync(outboxDir, { recursive: true });
  }
  const emailRecord = {
    id: `eml_${Date.now().toString(36)}`,
    to,
    subject,
    orderNumber: orderRef,
    sentAt: new Date().toISOString(),
    transport,
    deliveredLive,
    html,
  };
  try {
    fs.writeFileSync(
      path.join(outboxDir, `${orderRef || emailRecord.id}.html`),
      html,
      'utf8'
    );
  } catch (_) {}

  return emailRecord;
}

module.exports = {
  buildOrderEmailHtml,
  sendOrderConfirmationEmail,
};
