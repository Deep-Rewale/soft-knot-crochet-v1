const express =  require("express")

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

// Keep this identical to the customer-facing reference on Orders.jsx.
function getOrderReference(orderId) {
  return `SKC-${String(orderId || "").slice(-8).toUpperCase()}`;
}

function orderConfirmationEmail(user, order, cart) {
  const orderReference = getOrderReference(order._id);
  const frontendUrl = (
    process.env.URL_ACCESS || "http://localhost:5173"
  ).replace(/\/$/, "");

  // Set BRAND_LOGO_URL to a publicly accessible HTTPS logo image.
  const brandLogoUrl = (process.env.BRAND_LOGO_URL || "").trim();

  const brandHeader = brandLogoUrl
    ? `
      <img
        src="${escapeHtml(brandLogoUrl)}"
        alt="Soft Knot Crochet"
        width="190"
        style="display:block;width:190px;max-width:100%;height:auto;margin:0 auto;"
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

  // Prefer saved order items for quantities and historical prices.
  // Use the cart as a fallback for product names and images if the
  // order's product references have not been populated.
  const savedItems = Array.isArray(order?.items) ? order.items : [];
  const cartItems = Array.isArray(cart?.items) ? cart.items : [];

  const orderItems = savedItems.length ? savedItems : cartItems;

  const getProductId = (value) =>
    String(value?._id || value || "");

  const productsHTML = orderItems
    .map((item, index) => {
      const itemProduct = item.product;

      const cartItem =
        cartItems.find(
          (candidate) =>
            getProductId(candidate.product) ===
            getProductId(itemProduct)
        ) || cartItems[index];

      const product =
        itemProduct &&
        typeof itemProduct === "object" &&
        itemProduct.name
          ? itemProduct
          : cartItem?.product ||
            (typeof itemProduct === "object" ? itemProduct : {});

      const imageEntry =
        product?.images?.[0] ?? cartItem?.product?.images?.[0];

      const productImage =
        typeof imageEntry === "string"
          ? imageEntry
          : imageEntry?.url || "";

      const productName = escapeHtml(product?.name || "Handmade product");

      const quantity = Number(item.quantity ?? cartItem?.quantity ?? 0);

      const price = Number(
        item.priceAtOrder ??
          cartItem?.priceAtAddition ??
          product?.price ??
          0
      );

      const itemTotal = price * quantity;

      const productImageHTML = productImage
        ? `
          <img
            src="${escapeHtml(productImage)}"
            alt="${productName}"
            width="76"
            style="
              display:block;
              width:76px;
              height:82px;
              object-fit:cover;
              border:0;
              border-radius:5px;
              background-color:#F2F0E9;
            "
          >
        `
        : `
          <div style="
            width:76px;
            height:82px;
            background-color:#F2F0E9;
            color:#7D8A72;
            text-align:center;
            line-height:82px;
            font-size:23px;
          ">
            ✿
          </div>
        `;

      return `
        <tr>
          <td style="padding:17px 0;border-bottom:1px solid #EEEAE2;">
            <table
              role="presentation"
              width="100%"
              cellpadding="0"
              cellspacing="0"
              border="0"
            >
              <tr>
                <td width="84" valign="top">
                  ${productImageHTML}
                </td>

                <td valign="top" style="padding:3px 10px 0 12px;">
                  <p style="
                    margin:0 0 8px;
                    color:#292724;
                    font-size:14px;
                    line-height:1.5;
                    font-weight:600;
                  ">
                    ${productName}
                  </p>

                  <p style="
                    margin:0 0 5px;
                    color:#827D74;
                    font-size:12px;
                    line-height:1.5;
                  ">
                    Qty: ${quantity}
                  </p>

                  <p style="
                    margin:0;
                    color:#827D74;
                    font-size:12px;
                    line-height:1.5;
                  ">
                    ₹${formatPrice(price)} each
                  </p>
                </td>

                <td
                  valign="top"
                  align="right"
                  style="
                    padding-top:3px;
                    color:#465640;
                    font-size:13px;
                    font-weight:600;
                    white-space:nowrap;
                  "
                >
                  ₹${formatPrice(itemTotal)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `;
    })
    .join("");

  const totalItems = orderItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const customerName = escapeHtml(user?.username || "there");
  const paymentMethod = escapeHtml(order.paymentMethod || "Not specified");
  const orderStatus = escapeHtml(order.orderStatus || "Pending");

  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Date unavailable";

  const address = order.shippingAddress || {};

  const addressParts = [
    address.fullName,
    address.phoneNumber,
    address.address,
    [address.city, address.state].filter(Boolean).join(", "),
    [address.country, address.pincode].filter(Boolean).join(" - "),
  ].filter(Boolean);

  const shippingAddressHTML = addressParts.length
    ? addressParts.map(escapeHtml).join("<br>")
    : "Delivery address unavailable";

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1.0">
        <meta name="color-scheme" content="light">
        <title>Your order | Soft Knot Crochet</title>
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
                    ${brandHeader}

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

                <!-- Confirmation message -->
                <tr>
                  <td style="padding:36px 28px 23px;">
                    <p style="
                      margin:0 0 16px;
                      color:#708065;
                      font-size:10px;
                      font-weight:bold;
                      letter-spacing:2px;
                      text-transform:uppercase;
                    ">
                      THANK YOU FOR YOUR ORDER
                    </p>

                    <h1 style="
                      margin:0;
                      color:#292724;
                      font-family:Georgia,'Times New Roman',serif;
                      font-size:31px;
                      line-height:1.25;
                      font-weight:normal;
                    ">
                      Something lovely is on its way.
                    </h1>

                    <p style="
                      margin:16px 0 0;
                      color:#746F65;
                      font-size:14px;
                      line-height:1.8;
                    ">
                      Hi ${customerName}, thank you for choosing Soft Knot
                      Crochet. We're delighted that one of our handmade
                      pieces will soon be part of your world.
                    </p>
                  </td>
                </tr>

                <!-- Order reference -->
                <tr>
                  <td style="padding:0 28px 28px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="background-color:#F7F6F1;"
                    >
                      <tr>
                        <td style="padding:19px 18px;">
                          <p style="
                            margin:0 0 7px;
                            color:#898477;
                            font-size:10px;
                            letter-spacing:1.4px;
                            text-transform:uppercase;
                          ">
                            Your order reference
                          </p>

                          <p style="
                            margin:0;
                            color:#292724;
                            font-size:17px;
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
                          line-height:1.8;
                        ">
                          <strong style="color:#292724;">Order date:</strong>
                          ${escapeHtml(orderDate)}
                          &nbsp;&nbsp;·&nbsp;&nbsp;
                          <strong style="color:#292724;">Status:</strong>
                          ${orderStatus}
                          <br>
                          <strong style="color:#292724;">Payment:</strong>
                          ${paymentMethod}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Products -->
                <tr>
                  <td style="padding:0 28px;">
                    <h2 style="
                      margin:0;
                      color:#292724;
                      font-family:Georgia,'Times New Roman',serif;
                      font-size:22px;
                      font-weight:normal;
                    ">
                      Made for you
                    </h2>

                    <p style="
                      margin:8px 0 9px;
                      color:#898477;
                      font-size:12px;
                      line-height:1.6;
                    ">
                      Here's what's included in your order.
                    </p>

                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                    >
                      ${productsHTML || `
                        <tr>
                          <td style="padding:18px 0;color:#827D74;font-size:13px;">
                            Your order items
                          </td>
                        </tr>
                      `}
                    </table>
                  </td>
                </tr>

                <!-- Total -->
                <tr>
                  <td style="padding:25px 28px 29px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="border-top:1px solid #DED9CF;"
                    >
                      <tr>
                        <td style="
                          padding:18px 0 0;
                          color:#827D74;
                          font-size:13px;
                        ">
                          Total items
                        </td>

                        <td align="right" style="
                          padding:18px 0 0;
                          color:#292724;
                          font-size:13px;
                        ">
                          ${totalItems}
                        </td>
                      </tr>

                      <tr>
                        <td style="
                          padding:15px 0 0;
                          color:#292724;
                          font-family:Georgia,'Times New Roman',serif;
                          font-size:22px;
                        ">
                          Total paid / due
                        </td>

                        <td align="right" style="
                          padding:15px 0 0;
                          color:#465640;
                          font-size:20px;
                          font-weight:bold;
                          white-space:nowrap;
                        ">
                          ₹${formatPrice(order.totalPrice)}
                        </td>
                      </tr>
                    </table>

                    <p style="
                      margin:12px 0 0;
                      color:#898477;
                      font-size:11px;
                      line-height:1.6;
                    ">
                      The amount above reflects the total saved on your order.
                      For Cash on Delivery, payment is due at delivery.
                    </p>
                  </td>
                </tr>

                <!-- Shipping address -->
                <tr>
                  <td style="padding:0 28px 30px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="background-color:#F7F6F1;"
                    >
                      <tr>
                        <td style="padding:20px;">
                          <p style="
                            margin:0 0 11px;
                            color:#708065;
                            font-size:10px;
                            font-weight:bold;
                            letter-spacing:1.6px;
                            text-transform:uppercase;
                          ">
                            SHIPPING TO
                          </p>

                          <p style="
                            margin:0;
                            color:#655F55;
                            font-size:13px;
                            line-height:1.9;
                          ">
                            ${shippingAddressHTML}
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Order CTA -->
                <tr>
                  <td align="center" style="padding:0 28px 37px;">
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
                      You can check your order status from your account.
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
                      Thank you for supporting our small handmade business.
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

module.exports = orderConfirmationEmail;