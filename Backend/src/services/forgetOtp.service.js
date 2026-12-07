const generateOtp =  require("../utils/generateOTP")
const sendEmail = require("../utils/sendEmail")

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

async function sendForgetOtp(user) {
  // Generate a password-reset OTP
  const otp = generateOtp();

  // OTP expires after five minutes
  const otpExpires = new Date(Date.now() + 5 * 60 * 1000);

  // Save OTP and expiry to the database
  user.otp = otp;
  user.otpExpires = otpExpires;

  await user.save();

  const username = escapeHtml(user.username || "there");
  const safeOtp = escapeHtml(otp);
  const logoUrl = (process.env.BRAND_LOGO_URL || "").trim();

  const brandHeader = logoUrl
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

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        >
        <meta name="color-scheme" content="light">
        <title>Password reset | Soft Knot Crochet</title>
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

                <!-- Introduction -->
                <tr>
                  <td style="padding:37px 28px 20px;">
                    <p style="
                      margin:0 0 12px;
                      color:#718166;
                      font-size:10px;
                      font-weight:bold;
                      letter-spacing:2px;
                      text-transform:uppercase;
                    ">
                      ACCOUNT SECURITY
                    </p>

                    <h1 style="
                      margin:0;
                      color:#292724;
                      font-family:Georgia,'Times New Roman',serif;
                      font-size:30px;
                      line-height:1.3;
                      font-weight:normal;
                    ">
                      A fresh start for your password.
                    </h1>

                    <p style="
                      margin:17px 0 0;
                      color:#746F65;
                      font-size:14px;
                      line-height:1.8;
                    ">
                      Hello ${username},
                    </p>

                    <p style="
                      margin:10px 0 0;
                      color:#746F65;
                      font-size:14px;
                      line-height:1.8;
                    ">
                      We received a request to reset the password for your
                      Soft Knot Crochet account. Use the verification code
                      below to continue securely.
                    </p>
                  </td>
                </tr>

                <!-- OTP -->
                <tr>
                  <td style="padding:14px 28px 12px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                      style="background-color:#F5F4EE;"
                    >
                      <tr>
                        <td align="center" style="padding:27px 15px 25px;">
                          <p style="
                            margin:0 0 17px;
                            color:#898477;
                            font-size:10px;
                            font-weight:bold;
                            letter-spacing:1.8px;
                            text-transform:uppercase;
                          ">
                            YOUR PASSWORD RESET CODE
                          </p>

                          <table
                            role="presentation"
                            align="center"
                            cellpadding="0"
                            cellspacing="0"
                            border="0"
                            style="
                              background-color:#FFFFFF;
                              border:1px solid #DBE1D4;
                            "
                          >
                            <tr>
                              <td align="center" style="
                                padding:19px 22px;
                                color:#465640;
                                font-size:30px;
                                font-weight:bold;
                                letter-spacing:8px;
                                white-space:nowrap;
                              ">
                                ${safeOtp}
                              </td>
                            </tr>
                          </table>

                          <p style="
                            margin:17px 0 0;
                            color:#746F65;
                            font-size:12px;
                            line-height:1.7;
                          ">
                            This code expires in
                            <strong style="color:#292724;">5 minutes.</strong>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Security notice -->
                <tr>
                  <td style="padding:16px 28px 31px;">
                    <table
                      role="presentation"
                      width="100%"
                      cellpadding="0"
                      cellspacing="0"
                      border="0"
                    >
                      <tr>
                        <td
                          width="4"
                          style="background-color:#8B9A7E;"
                        ></td>

                        <td style="
                          padding:13px 15px;
                          background-color:#FAF9F6;
                          color:#746F65;
                          font-size:12px;
                          line-height:1.8;
                        ">
                          <strong style="color:#292724;">
                            Keep your code private.
                          </strong>
                          Never share this OTP with anyone. Soft Knot Crochet
                          will not ask you to disclose your verification code.

                          <br><br>

                          If you didn't request a password reset, ignore this
                          email. Your password will remain unchanged unless
                          someone successfully completes the reset process.
                        </td>
                      </tr>
                    </table>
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
                      This is an automated email. Please do not reply.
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

  await sendEmail({
    to: user.email,
    subject: "Password reset code | Soft Knot Crochet",
    html,
  });
}

module.exports = sendForgetOtp;