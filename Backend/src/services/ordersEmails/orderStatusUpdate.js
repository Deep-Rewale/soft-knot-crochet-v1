function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
}

// Keep this identical to your confirmation email and Orders.jsx.
function getOrderReference(orderId) {
  return `SKC-${String(orderId || "").slice(-8).toUpperCase()}`;
}

function orderStatusUpdateEmail(user, order) {
  const status = order.orderStatus || "Pending";
  const orderReference = getOrderReference(order._id);

  const frontendUrl = (
    process.env.FRONTEND_URL || "http://localhost:5173"
  ).replace(/\/$/, "");

  const logoUrl = (process.env.BRAND_LOGO_URL || "").trim();

  const statusContent = {
    Pending: {
      icon: "◷",
      eyebrow: "ORDER RECEIVED",
      title: "We've got your order.",
      message:
        "Your order has arrived safely with us. We'll review it and get everything ready for the next step.",
      color: "#85663D",
      background: "#F4EBDD",
      note: "We'll keep you updated as your order progresses.",
    },

    Confirmed: {
      icon: "✓",
      eyebrow: "ORDER CONFIRMED",
      title: "It's official.",
      message:
        "Your order is confirmed! We're getting everything ready to begin preparing your handmade pieces.",
      color: "#53684A",
      background: "#EAF0E6",
      note: "Your next update will arrive when preparation begins.",
    },

    Preparing: {
      icon: "✿",
      eyebrow: "MADE WITH CARE",
      title: "A little love is taking shape.",
      message:
        "Your handmade order is now being prepared. Each piece takes care, patience, and a little bit of love.",
      color: "#795F8A",
      background: "#F0E9F5",
      note: "Your order is being prepared and can no longer be cancelled.",
    },

    Shipped: {
      icon: "↗",
      eyebrow: "ON THE WAY",
      title: "Your parcel is on its way.",
      message:
        "Good news! Your order has been shipped. We hope opening your parcel feels just as special as choosing it.",
      color: "#526F89",
      background: "#E8EFF5",
      note: "Keep an eye out for your handmade treasures.",
    },

    Delivered: {
      icon: "♡",
      eyebrow: "HAPPILY DELIVERED",
      title: "Made with love, delivered to you.",
      message:
        "Your order has been delivered! We hope your handmade pieces bring a little extra joy to your day.",
      color: "#46704D",
      background: "#E5F0E6",
      note: "Thank you for supporting our small handmade business.",
    },

    Cancelled: {
      icon: "×",
      eyebrow: "ORDER CANCELLED",
      title: "Your order has been cancelled.",
      message:
        "Your order is now marked as cancelled. Please contact us if you have questions about your order or payment.",
      color: "#A05246",
      background: "#F7E9E6",
      note: "Any eligible refund will depend on your payment and refund process.",
    },
  };

  const currentStatus = statusContent[status] || {
    icon: "•",
    eyebrow: "ORDER UPDATE",
    title: "There's an update to your order.",
    message: `Your order status is now ${status}.`,
    color: "#5F7355",
    background: "#E8EFE4",
    note: "Visit your account to see your latest order information.",
  };

  const customerName = escapeHtml(user?.username || "there");
  const safeStatus = escapeHtml(status);
  const safePaymentMethod = escapeHtml(
    order.paymentMethod || "Not specified"
  );

  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Date unavailable";

  const shipping = order.shippingAddress || {};

  const addressParts = [
    shipping.fullName,
    shipping.phoneNumber,
    shipping.address,
    [shipping.city, shipping.state].filter(Boolean).join(", "),
    [shipping.country, shipping.pincode].filter(Boolean).join(" - "),
  ].filter(Boolean);

  const shippingAddress = addressParts.length
    ? addressParts.map(escapeHtml).join("<br>")
    : "Delivery address unavailable";

  const headerLogo = logoUrl
    ? `
      <img
        src="${escapeHtml(logoUrl)}"
        alt="Soft Knot Crochet"
        width="190"
        style="
          display:block;
          width:190px;
          max-width:100%;
          height:auto;
          margin:0 auto;
        "
      >
    `
    : `
      <p style="
        margin:0;
        color:#292724;
        font-family:Georgia,'Times New Roman',serif;
        font-size:27px;
        font-weight:normal;
        letter-spacing:-0.5px;
      ">
        Soft Knot Crochet
      </p>
      <p style="
        margin:8px 0 0;
        color:#777D6E;
        font-size:10px;
        letter-spacing:2.5px;
        text-transform:uppercase;
      ">
        Handmade with care
      </p>
    `;

  const iconHTML = `
    <table
      role="presentation"
      width="58"
      height="58"
      cellpadding="0"
      cellspacing="0"
      border="0"
      style="
        width:58px;
        height:58px;
        background-color:${currentStatus.background};
        border-radius:50%;
      "
    >
      <tr>
        <td
          align="center"
          valign="middle"
          style="
            color:${currentStatus.color};
            font-family:Arial,Helvetica,sans-serif;
            font-size:27px;
          "
        >
          ${currentStatus.icon}
        </td>
      </tr>
    </table>
  `;

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta name="color-scheme" content="light">
        <title>Your order update | Soft Knot Crochet</title>
      </head>

      <body style="
        margin:0;
        padding:0;
        background-color:#F5F3ED;
        color:#292724;
        font-family:Arial,Helvetica,sans-serif;
      ">
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          border="0"
          style="background-color:#F5F3ED;"
        >
          <tr>
            <td align="center" style="padding:28px 12px 36px;">
              <table
                role="presentation"
                width="600"
                cellpadding="0"
                cellspacing="0"
                border="0"
                style="
                  width:100%;
                  max-width:600px;
                  background-color:#FFFFFF;
                "
              >
                <!-- Brand header -->
                <tr>
                  <td
                    align="center"
                    style="
                      padding:30px 24px 25px;
                      border-bottom:1px solid #EEEAE2;
                    "
                  >
                    ${headerLogo}

                    <p style="
                      margin:14px 0 0;
                      color:#898477;
                      font-size:10px;
                      letter-spacing:2px;
                      text-transform:uppercase;
                    ">
                      A little something, made with love
                    </p>
                  </td>
                </tr>

                <!-- Status introduction -->
                <tr>
                  <td align="center" style="padding:36px 28px 26px;">
                    ${iconHTML}

                    <p style="
                      margin:23px 0 10px;
                      color:${currentStatus.color};
                      font-size:10px;
                      font-weight:bold;
                      letter-spacing:2px;
                    ">
                      ${currentStatus.eyebrow}
                    </p>

                    <h1 style="
                      margin:0;
                      color:#292724;
                      font-family:Georgia,'Times New Roman',serif;
                      font-size:30px;
                      line-height:1.3;
                      font-weight:normal;
                    ">
                      ${currentStatus.title}
                    </h1>

                    <p style="
                      margin:17px 0 0;
                      color:#746F65;
                      font-size:14px;
                      line-height:1.8;
                    ">
                      Hi ${customerName},
                    </p>

                    <p style="
                      margin:7px 0 0;
                      color:#746F65;
                      font-size:14px;
                      line-height:1.8;
                    ">
                      ${currentStatus.message}
                    </p>
                  </td>
                </tr>

                <!-- Status note -->
                <tr>
                  <td style="padding:0 28px 27px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="background-color:${currentStatus.background};"
                    >
                      <tr>
                        <td style="
                          padding:15px 17px;
                          color:${currentStatus.color};
                          font-size:12px;
                          line-height:1.7;
                        ">
                          ${currentStatus.note}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Order details -->
                <tr>
                  <td style="padding:0 28px 28px;">
                    <p style="
                      margin:0 0 13px;
                      color:#898477;
                      font-size:10px;
                      font-weight:bold;
                      letter-spacing:1.8px;
                    ">
                      YOUR ORDER DETAILS
                    </p>

                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="background-color:#F7F6F1;"
                    >
                      <tr>
                        <td style="padding:19px 18px 13px;">
                          <p style="
                            margin:0 0 7px;
                            color:#898477;
                            font-size:10px;
                            letter-spacing:1.3px;
                            text-transform:uppercase;
                          ">
                            Order reference
                          </p>

                          <p style="
                            margin:0;
                            color:#292724;
                            font-size:16px;
                            font-weight:bold;
                            letter-spacing:1px;
                          ">
                            ${escapeHtml(orderReference)}
                          </p>
                        </td>
                      </tr>

                      <tr>
                        <td style="
                          padding:0 18px 18px;
                          color:#746F65;
                          font-size:12px;
                          line-height:1.9;
                        ">
                          <strong style="color:#292724;">Date:</strong>
                          ${escapeHtml(orderDate)}
                          <br>

                          <strong style="color:#292724;">Status:</strong>
                          <span style="color:${currentStatus.color};font-weight:bold;">
                            ${safeStatus}
                          </span>
                          <br>

                          <strong style="color:#292724;">Payment:</strong>
                          ${safePaymentMethod}
                          <br>

                          <strong style="color:#292724;">Order total:</strong>
                          ₹${formatPrice(order.totalPrice)}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Delivery address -->
                <tr>
                  <td style="padding:0 28px 29px;">
                    <p style="
                      margin:0 0 13px;
                      color:#898477;
                      font-size:10px;
                      font-weight:bold;
                      letter-spacing:1.8px;
                    ">
                      DELIVERY ADDRESS
                    </p>

                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="border:1px solid #EEEAE2;"
                    >
                      <tr>
                        <td style="
                          padding:19px;
                          color:#746F65;
                          font-size:13px;
                          line-height:1.9;
                        ">
                          ${shippingAddress}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- CTA -->
                <tr>
                  <td align="center" style="padding:0 28px 35px;">
                    <a
                      href="${escapeHtml(`${frontendUrl}/orders`)}"
                      style="
                        display:inline-block;
                        padding:15px 25px;
                        background-color:#5F7355;
                        color:#FFFFFF;
                        text-decoration:none;
                        font-size:12px;
                        font-weight:bold;
                        letter-spacing:0.5px;
                      "
                    >
                      VIEW YOUR ORDER &nbsp; →
                    </a>

                    <p style="
                      margin:15px 0 0;
                      color:#898477;
                      font-size:11px;
                      line-height:1.7;
                    ">
                      Your order status may change as it moves through our process.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td
                    align="center"
                    style="
                      padding:25px 24px;
                      border-top:1px solid #EEEAE2;
                      background-color:#FAF9F6;
                    "
                  >
                    <p style="
                      margin:0;
                      color:#292724;
                      font-family:Georgia,'Times New Roman',serif;
                      font-size:18px;
                    ">
                      Handmade, never ordinary.
                    </p>

                    <p style="
                      margin:9px 0 0;
                      color:#898477;
                      font-size:11px;
                      line-height:1.8;
                    ">
                      Thank you for being part of our handmade story.
                      <br>
                      © ${new Date().getFullYear()} Soft Knot Crochet
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

module.exports = orderStatusUpdateEmail;
